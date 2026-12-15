package com.project.casino.service.game.dice;

import java.security.SecureRandom;
import java.util.*;
import org.springframework.stereotype.Service;

@Service
public class DiceTableService {
    private enum Game { SIC_BO, CHUCK, CRAPS }
    private enum Phase { IDLE, SHUFFLE, BETTING, SHOOT, ROLL, RESULT }
    private static final int PRACTICE_BALANCE = 10000;
    private static final int MINIMUM_BET = 100;
    private static final Set<Integer> CHIPS = new HashSet<>(Arrays.asList(100, 500, 1000, 5000));

    private static final class Player {
        long seen;
        int balance = PRACTICE_BALANCE;
        Game game;
    }

    private static final class Bet {
        final String choice;
        final int amount;
        int payout;

        Bet(String choice, int amount) {
            this.choice = choice;
            this.amount = amount;
        }
    }

    private static final class Table {
        final Game game;
        Phase phase = Phase.IDLE;
        long round, deadline, started, lastShooter, shooter;
        int point, missedThrows;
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

    public DiceTableService() {
        for (Game game : Game.values()) tables.put(game, new Table(game));
    }

    public synchronized Map<String, Object> state(long user) {
        Player player = touch(user);
        long now = System.currentTimeMillis();
        advance(now);
        return snapshot(user, player, now);
    }

    public synchronized Map<String, Object> action(long user, Map<String, Object> request) {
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
            if (game == Game.CRAPS && connected(now) < 2) throw new IllegalArgumentException("크랩스는 2명부터 시작할 수 있습니다.");
            refillPracticeBalance(user);
            player.game = game;
            advance(now);
            return snapshot(user, player, now);
        }
        Table table = tables.get(player.game);
        if (table == null || table.round != number(request, "round") || table.started != number(request, "stage")) {
            throw new IllegalArgumentException("판이 바뀌었습니다.");
        }
        if ("bet".equals(action)) {
            placeBet(user, player, table, request);
            advance(now);
        }
        else if ("throw".equals(action) && table.phase == Phase.SHOOT && table.shooter == user && atTable(table.game, now).size() >= 2) {
            table.missedThrows = 0;
            roll(table, now);
        }
        else throw new IllegalArgumentException("지금 할 수 없는 행동입니다.");
        return snapshot(user, player, now);
    }

    private Player touch(long user) {
        Player player = players.computeIfAbsent(user, id -> new Player());
        player.seen = System.currentTimeMillis();
        return player;
    }

    private void refillPracticeBalance(long user) {
        Player player = players.get(user);
        if (player.balance >= MINIMUM_BET) return;
        boolean unsettled = tables.values().stream().anyMatch(table ->
                table.phase != Phase.IDLE && table.phase != Phase.RESULT && table.bets.containsKey(user));
        if (!unsettled) player.balance = PRACTICE_BALANCE;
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

    private void placeBet(long user, Player player, Table table, Map<String, Object> request) {
        if (table.phase != Phase.BETTING) throw new IllegalArgumentException("베팅이 마감되었습니다.");
        if (table.bets.containsKey(user)) return;
        long rawAmount = number(request, "amount");
        String choice = String.valueOf(request.get("choice"));
        boolean valid = table.game == Game.SIC_BO ? Arrays.asList("SMALL", "BIG", "TRIPLE").contains(choice)
                : table.game == Game.CHUCK ? choice.matches("[1-6]") : Arrays.asList("PASS", "DONT_PASS").contains(choice);
        if (!valid || rawAmount > 5000 || rawAmount < MINIMUM_BET || !CHIPS.contains((int) rawAmount)) {
            throw new IllegalArgumentException("선택과 칩 단위를 확인하세요.");
        }
        if (player.balance < rawAmount) throw new IllegalArgumentException("연습 칩이 부족합니다.");
        player.balance -= (int) rawAmount;
        table.bets.put(user, new Bet(choice, (int) rawAmount));
    }

    private void advance(long now) {
        for (Table table : tables.values()) {
            List<Long> present = atTable(table.game, now);
            if (table.phase == Phase.IDLE || table.phase == Phase.RESULT && now >= table.deadline) {
                if (present.size() < (table.game == Game.CRAPS ? 2 : 1)) {
                    table.phase = Phase.IDLE;
                    continue;
                }
                begin(table, present, now);
            } else if (table.phase == Phase.BETTING) {
                if (table.game == Game.CRAPS && present.size() < 2) {
                    cancel(table, now);
                } else if (present.isEmpty() && table.bets.isEmpty()) {
                    table.phase = Phase.IDLE;
                } else if (!table.bets.isEmpty() && present.stream().allMatch(id ->
                        table.bets.containsKey(id) || players.get(id).balance < MINIMUM_BET)) {
                    if (table.game != Game.CRAPS) roll(table, now);
                    else {
                        if (!present.contains(table.shooter)) table.shooter = nextShooter(present, table.shooter);
                        phase(table, Phase.SHOOT, now, 10000);
                    }
                }
            } else if (now >= table.deadline) {
                switch (table.phase) {
                    case SHUFFLE: phase(table, Phase.BETTING, now, 0); break;
                    case SHOOT:
                        if (present.size() < 2 || ++table.missedThrows >= present.size()) cancel(table, now);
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
        present.forEach(this::refillPracticeBalance);
        table.round++;
        table.bets.clear();
        table.dice = new int[0];
        table.point = 0;
        table.missedThrows = 0;
        table.outcome = "";
        if (table.game == Game.CRAPS) {
            table.shooter = nextShooter(present, table.lastShooter);
            table.lastShooter = table.shooter;
        }
        phase(table, Phase.SHUFFLE, now, 1800);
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
            if (!present.contains(table.shooter)) table.shooter = nextShooter(present, table.shooter);
            phase(table, Phase.SHOOT, now, 10000);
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
            bet.payout = bet.amount * multiplier;
            players.get(user).balance += bet.payout;
        });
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
        data.put("balance", player.balance);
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
        data.put("myTurn", table.phase == Phase.SHOOT && table.shooter == user);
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
            throw new IllegalArgumentException("정수 값이 필요합니다.");
        }
        return ((Number) value).longValue();
    }
}
