package com.project.casino.service.game.dice;

import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.stereotype.Service;

@Service
public class DiceTableService implements InitializingBean, DisposableBean {
    private enum Game { SIC_BO, CHUCK, CRAPS }
    private enum Phase { IDLE, SHUFFLE, BETTING, SHOOT, ROLL, RESULT }
    private static final int MINIMUM_BET = 100;
    private static final Set<Integer> CHIPS = new HashSet<>(Arrays.asList(100, 500, 1000, 5000));

    private static final class Player {
        long seen;
        Game game;
    }

    private static final class Bet {
        final String choice;
        final int amount;
        final long stakeId;
        long payout;

        Bet(String choice, int amount, long stakeId) {
            this.stakeId = stakeId;
            this.choice = choice;
            this.amount = amount;
        }
    }

    private static final class Table {
        final Game game;
        Phase phase = Phase.IDLE;
        long round, deadline, started, lastShooter, shooter;
        int point, missedThrows;
        boolean dealerShoots;
        int[] dice = {};
        String outcome = "";
        final Map<Long, Bet> bets = new HashMap<>();

        Table(Game game) {
            this.game = game;
        }
    }

    private final Map<Long, Player> players = new HashMap<>();
    private final Map<Game, Table> tables = new EnumMap<>(Game.class);
    private final SecureRandom random = new SecureRandom();

    private static final Logger LOG = LoggerFactory.getLogger(DiceTableService.class);
    private final DiceChipStore wallet;
    private ScheduledExecutorService timer;
    private boolean recovered;

    public DiceTableService(DiceChipStore wallet) {
        this.wallet = wallet;
        for (Game game : Game.values()) tables.put(game, new Table(game));
    }

    @Override
    public void afterPropertiesSet() {
        timer = Executors.newSingleThreadScheduledExecutor(task -> {
            Thread thread = new Thread(task, "dice-round-clock");
            thread.setDaemon(true);
            return thread;
        });
        timer.scheduleWithFixedDelay(this::tick, 300, 300, TimeUnit.MILLISECONDS);
    }

    @Override
    public void destroy() {
        if (timer != null) timer.shutdownNow();
    }

    private synchronized void tick() {
        if (!recovered) return;
        try { advance(System.currentTimeMillis()); }
        catch (RuntimeException error) { LOG.warn("Dice round update failed", error); }
    }

    private void recoverIfNeeded() {
        if (recovered) return;
        wallet.recover();
        recovered = true;
    }

    public synchronized Map<String, Object> state(long user) {
        recoverIfNeeded();
        Player player = touch(user);
        long now = System.currentTimeMillis();
        advance(now);
        return snapshot(user, player, now);
    }

    public synchronized Map<String, Object> action(long user, Map<String, Object> request) {
        recoverIfNeeded();
        long now = System.currentTimeMillis();
        Player player = touch(user);
        advance(now);
        String action = String.valueOf(request.get("action"));
        if ("leave".equals(action) || "menu".equals(action)) {
            player.game = null;
            if ("leave".equals(action)) player.seen = 0;
            advance(now);
            return snapshot(user, player, now);
        }
        if ("select".equals(action)) {
            Game game = Game.valueOf(String.valueOf(request.get("game")));
            player.game = game;
            advance(now);
            return snapshot(user, player, now);
        }
        Table table = tables.get(player.game);
        if (table == null || table.round != number(request, "round") || table.started != number(request, "stage")) {
            throw new IllegalArgumentException("DICE_ROUND_CHANGED");
        }
        if ("bet".equals(action)) {
            placeBet(user, table, request);
            advance(now);
        }
        else if ("throw".equals(action) && table.phase == Phase.SHOOT && table.shooter == user && !table.dealerShoots) {
            table.missedThrows = 0;
            roll(table, now);
        }
        else throw new IllegalArgumentException("DICE_ACTION_UNAVAILABLE");
        return snapshot(user, player, now);
    }

    private Player touch(long user) {
        Player player = players.computeIfAbsent(user, id -> new Player());
        player.seen = System.currentTimeMillis();
        return player;
    }

    private long connected(long now) {
        return players.values().stream().filter(player -> now - player.seen < 15000).count();
    }

    private List<Long> atTable(Game game, long now) {
        List<Long> present = new ArrayList<>();
        players.forEach((id, player) -> {
            if (player.game == game && now - player.seen < 15000) present.add(id);
        });
        Collections.sort(present);
        return present;
    }

    private void placeBet(long user, Table table, Map<String, Object> request) {
        if (table.phase != Phase.BETTING) throw new IllegalArgumentException("DICE_BET_CLOSED");
        if (table.bets.containsKey(user)) return;
        long rawAmount = number(request, "amount");
        String choice = String.valueOf(request.get("choice"));
        boolean valid = table.game == Game.SIC_BO ? Arrays.asList("SMALL", "BIG", "TRIPLE").contains(choice)
                : table.game == Game.CHUCK ? choice.matches("[1-6]") : Arrays.asList("PASS", "DONT_PASS").contains(choice);
        if (!valid || rawAmount > 5000 || rawAmount < MINIMUM_BET || !CHIPS.contains((int) rawAmount)) {
            throw new IllegalArgumentException("DICE_INVALID_BET");
        }
        long stakeId = wallet.stake(user, rawAmount, table.game.name() + " #" + table.round + " / " + choice);
        table.bets.put(user, new Bet(choice, (int) rawAmount, stakeId));
    }

    private void advance(long now) {
        for (Table table : tables.values()) {
            List<Long> present = atTable(table.game, now);
            if (table.phase == Phase.IDLE || table.phase == Phase.RESULT && now >= table.deadline) {
                if (present.isEmpty()) {
                    table.phase = Phase.IDLE;
                    continue;
                }
                begin(table, present, now);
            } else if (table.phase == Phase.BETTING) {
                if (present.isEmpty()) {
                    if (table.bets.isEmpty()) table.phase = Phase.IDLE;
                    else cancel(table, now);
                } else if (!table.bets.isEmpty() && present.stream().allMatch(id ->
                        table.bets.containsKey(id) || wallet.balance(id) < MINIMUM_BET)) {
                    if (table.game != Game.CRAPS) roll(table, now);
                    else beginThrow(table, present, now);
                }
            } else if (now >= table.deadline) {
                switch (table.phase) {
                    case SHUFFLE: phase(table, Phase.BETTING, now, 0); break;
                    case SHOOT:
                        if (present.isEmpty()) cancel(table, now);
                        else if (table.dealerShoots || present.size() == 1) roll(table, now);
                        else if (++table.missedThrows >= present.size()) cancel(table, now);
                        else {
                            table.shooter = nextShooter(present, table.shooter);
                            phase(table, Phase.SHOOT, now, 10000);
                        }
                        break;
                    case ROLL:
                        finishRoll(table, now, present);
                        break;
                    default: break;
                }
            }
        }
    }

    private void begin(Table table, List<Long> present, long now) {
        table.round++;
        table.bets.clear();
        table.dice = new int[0];
        table.point = 0;
        table.missedThrows = 0;
        table.outcome = "";
        table.dealerShoots = table.game == Game.CRAPS && present.size() == 1;
        if (table.game == Game.CRAPS && !table.dealerShoots) {
            table.shooter = nextShooter(present, table.lastShooter);
            table.lastShooter = table.shooter;
        }
        phase(table, Phase.SHUFFLE, now, 1800);
    }

    private void beginThrow(Table table, List<Long> present, long now) {
        if (table.dealerShoots || present.size() == 1) {
            table.dealerShoots = true;
            table.shooter = 0;
            phase(table, Phase.SHOOT, now, 1100);
        } else {
            if (!present.contains(table.shooter)) table.shooter = nextShooter(present, table.shooter);
            phase(table, Phase.SHOOT, now, 10000);
        }
    }

    private long nextShooter(List<Long> present, long previous) {
        for (long player : present) if (player > previous) return player;
        return present.get(0);
    }

    private void roll(Table table, long now) {
        table.dice = random.ints(table.game == Game.CRAPS ? 2 : 3, 1, 7).toArray();
        phase(table, Phase.ROLL, now, 2200);
    }

    private void finishRoll(Table table, long now, List<Long> present) {
        int total = Arrays.stream(table.dice).sum();
        if (table.game == Game.CRAPS) {
            if (table.point == 0 && !Arrays.asList(2, 3, 7, 11, 12).contains(total)) {
                table.point = total;
                table.outcome = "POINT";
            } else if (table.point != 0 && total != table.point && total != 7) {
                table.outcome = "CONTINUE";
            } else {
                table.outcome = table.point == 0 && total == 12 ? "DONT_PUSH"
                        : (table.point == 0 ? total == 7 || total == 11 : total == table.point) ? "PASS" : "DONT_PASS";
                settle(table, now);
                return;
            }
            if (present.isEmpty()) {
                cancel(table, now);
                return;
            }
            beginThrow(table, present, now);
            return;
        }
        table.outcome = table.game == Game.CHUCK ? "NUMBER"
                : table.dice[0] == table.dice[1] && table.dice[1] == table.dice[2] ? "TRIPLE"
                : total <= 10 ? "SMALL" : "BIG";
        settle(table, now);
    }

    private void cancel(Table table, long now) {
        table.outcome = "CANCELLED";
        settle(table, now);
    }

    private void settle(Table table, long now) {
        Map<Long, Long> payouts = new TreeMap<>();
        table.bets.forEach((user, bet) -> {
            int multiplier = 0;
            if ("CANCELLED".equals(table.outcome)) multiplier = 1;
            else if (table.game == Game.CHUCK) {
                int number = Integer.parseInt(bet.choice);
                int hits = (int) Arrays.stream(table.dice).filter(value -> value == number).count();
                multiplier = hits == 0 ? 0 : hits + 1;
            } else if (bet.choice.equals(table.outcome)) {
                multiplier = "TRIPLE".equals(table.outcome) ? 31 : 2;
            } else if ("DONT_PUSH".equals(table.outcome) && "DONT_PASS".equals(bet.choice)) multiplier = 1;
            bet.payout = (long) bet.amount * multiplier;
            payouts.put(bet.stakeId, bet.payout);
        });
        wallet.settle(payouts, table.game.name(), "CANCELLED".equals(table.outcome));
        phase(table, Phase.RESULT, now, 8500);
    }

    private void phase(Table table, Phase phase, long now, long duration) {
        table.phase = phase;
        table.started = now;
        table.deadline = now + duration;
    }

    private Map<String, Object> snapshot(long user, Player player, long now) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("connected", connected(now));
        data.put("balance", wallet.balance(user));
        data.put("accountWallet", true);
        data.put("now", now);
        if (player.game == null) return data;
        Table table = tables.get(player.game);
        boolean show = table.phase == Phase.RESULT || table.phase == Phase.SHOOT;
        data.put("game", table.game.name());
        data.put("phase", table.phase.name());
        data.put("round", table.round);
        data.put("started", table.started);
        data.put("deadline", table.deadline);
        data.put("tablePlayers", atTable(table.game, now).size());
        data.put("point", table.point);
        data.put("dealerShoots", table.dealerShoots);
        data.put("myTurn", table.phase == Phase.SHOOT && !table.dealerShoots && table.shooter == user);
        data.put("dice", show ? table.dice.clone() : new int[0]);
        data.put("outcome", show ? table.outcome : "");
        Bet bet = table.bets.get(user);
        if (bet != null) {
            data.put("choice", bet.choice);
            data.put("amount", bet.amount);
            if (table.phase == Phase.RESULT) data.put("net", bet.payout - bet.amount);
        }
        return data;
    }

    private long number(Map<String, Object> request, String key) {
        Object value = request.get(key);
        if (!(value instanceof Number) || ((Number) value).doubleValue() != ((Number) value).longValue()) {
            throw new IllegalArgumentException("DICE_INVALID_NUMBER");
        }
        return ((Number) value).longValue();
    }
}
