package com.project.casino.service;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Component;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

@Component
public class GameEngine {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private static final String[] SUITS = {"S", "H", "D", "C"};
    private static final String[] RANKS = {"A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"};

    private static final Set<Integer> RED_NUMBERS = new HashSet<>(Arrays.asList(
            1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36
    ));

    private static final String[] SLOT_SYMBOLS = {"CHERRY", "LEMON", "BAR", "BELL", "DIAMOND", "SEVEN"};
    private static final int[] SLOT_WEIGHTS = {30, 25, 18, 13, 9, 5}; // 합계 100

    public static class RoundOutcome {
        private final String gameCode;
        private final Map<String, Object> resultMap;
        private final String resultJson;

        public RoundOutcome(String gameCode, Map<String, Object> resultMap, String resultJson) {
            this.gameCode = gameCode;
            this.resultMap = resultMap;
            this.resultJson = resultJson;
        }

        public String getGameCode() { return gameCode; }
        public Map<String, Object> getResultMap() { return resultMap; }
        public String getResultJson() { return resultJson; }
    }

    public static class BetSettlement {
        private final long payoutAmount;
        private final String status;

        public BetSettlement(long payoutAmount, String status) {
            this.payoutAmount = payoutAmount;
            this.status = status;
        }

        public long getPayoutAmount() { return payoutAmount; }
        public String getStatus() { return status; }
    }

    public String validateAndNormalizeBetOption(String gameCode, String betOption) {
        if (gameCode == null || gameCode.trim().isEmpty()) {
            throw new IllegalArgumentException("게임 코드는 필수입니다.");
        }
        String code = gameCode.trim().toUpperCase();

        if ("SLOT".equals(code)) {
            if (betOption == null || betOption.trim().isEmpty()) {
                return "SPIN";
            }
            String opt = betOption.trim().toUpperCase();
            if (!"SPIN".equals(opt)) {
                throw new IllegalArgumentException("SLOT 베팅 옵션은 SPIN만 지원합니다.");
            }
            return opt;
        }

        if (betOption == null || betOption.trim().isEmpty()) {
            throw new IllegalArgumentException("베팅 옵션(betOption)은 필수입니다.");
        }
        String opt = betOption.trim().toUpperCase();

        if ("BACCARAT".equals(code)) {
            if (!"PLAYER".equals(opt) && !"BANKER".equals(opt) && !"TIE".equals(opt)) {
                throw new IllegalArgumentException("BACCARAT 베팅 옵션은 PLAYER, BANKER, TIE 중 하나여야 합니다.");
            }
            return opt;
        }

        if ("ROULETTE".equals(code)) {
            if ("RED".equals(opt) || "BLACK".equals(opt) || "EVEN".equals(opt) || "ODD".equals(opt)
                    || "LOW".equals(opt) || "HIGH".equals(opt)
                    || "DOZEN_1".equals(opt) || "DOZEN_2".equals(opt) || "DOZEN_3".equals(opt)) {
                return opt;
            }
            if (opt.startsWith("NUM_")) {
                try {
                    int num = Integer.parseInt(opt.substring(4));
                    if (num >= 0 && num <= 36) {
                        return "NUM_" + num;
                    }
                } catch (NumberFormatException ignored) {
                    // 아래 예외로 처리
                }
            }
            throw new IllegalArgumentException(
                    "지원하지 않는 ROULETTE 베팅 옵션입니다. (NUM_0~NUM_36, RED, BLACK, EVEN, ODD, LOW, HIGH, DOZEN_1~3)");
        }

        return opt;
    }

    public RoundOutcome generateRoundOutcome(String gameCode) {
        String code = gameCode.trim().toUpperCase();
        Map<String, Object> resultMap;

        if ("BACCARAT".equals(code)) {
            resultMap = playBaccarat();
        } else if ("ROULETTE".equals(code)) {
            resultMap = playRoulette();
        } else if ("SLOT".equals(code)) {
            resultMap = playSlot();
        } else {
            throw new IllegalArgumentException("서버 자동 판정을 지원하지 않는 게임입니다: " + code);
        }

        try {
            String json = OBJECT_MAPPER.writeValueAsString(resultMap);
            return new RoundOutcome(code, resultMap, json);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("게임 결과 JSON 직렬화에 실패했습니다.", e);
        }
    }

    public BetSettlement evaluateBet(String gameCode, String betOption, long betAmount, RoundOutcome outcome) {
        String code = gameCode.trim().toUpperCase();
        String opt = betOption.trim().toUpperCase();
        Map<String, Object> result = outcome.getResultMap();

        if ("BACCARAT".equals(code)) {
            return evaluateBaccarat(opt, betAmount, result);
        } else if ("ROULETTE".equals(code)) {
            return evaluateRoulette(opt, betAmount, result);
        } else if ("SLOT".equals(code)) {
            return evaluateSlot(betAmount, result);
        }

        throw new IllegalArgumentException("지원하지 않는 게임 코드입니다: " + code);
    }

    // ==================== 1. BACCARAT ====================

    private Map<String, Object> playBaccarat() {
        List<String> playerCards = new ArrayList<>();
        List<String> bankerCards = new ArrayList<>();

        playerCards.add(drawCard());
        bankerCards.add(drawCard());
        playerCards.add(drawCard());
        bankerCards.add(drawCard());

        int playerScore = calcBaccaratScore(playerCards);
        int bankerScore = calcBaccaratScore(bankerCards);

        // 내추럴(8 또는 9)이 아니면 3번째 카드 규칙 적용
        if (playerScore < 8 && bankerScore < 8) {
            Integer playerThirdPoint = null;
            if (playerScore <= 5) {
                String p3 = drawCard();
                playerCards.add(p3);
                playerThirdPoint = cardBaccaratValue(p3);
                playerScore = calcBaccaratScore(playerCards);
            }

            boolean bankerDraws;
            if (playerThirdPoint == null) {
                bankerDraws = (bankerScore <= 5);
            } else {
                bankerDraws = shouldBankerDraw(bankerScore, playerThirdPoint);
            }

            if (bankerDraws) {
                bankerCards.add(drawCard());
                bankerScore = calcBaccaratScore(bankerCards);
            }
        }

        String winner;
        if (playerScore > bankerScore) {
            winner = "PLAYER";
        } else if (bankerScore > playerScore) {
            winner = "BANKER";
        } else {
            winner = "TIE";
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("playerCards", playerCards);
        result.put("bankerCards", bankerCards);
        result.put("playerScore", playerScore);
        result.put("bankerScore", bankerScore);
        result.put("winner", winner);
        return result;
    }

    private BetSettlement evaluateBaccarat(String opt, long betAmount, Map<String, Object> result) {
        String winner = String.valueOf(result.get("winner"));

        if ("TIE".equals(opt)) {
            if ("TIE".equals(winner)) {
                return new BetSettlement(betAmount * 9L, "WON");
            }
            return new BetSettlement(0L, "LOST");
        }

        if ("TIE".equals(winner)) {
            return new BetSettlement(betAmount, "PUSH");
        }

        if ("PLAYER".equals(opt) && "PLAYER".equals(winner)) {
            return new BetSettlement(betAmount * 2L, "WON");
        }

        if ("BANKER".equals(opt) && "BANKER".equals(winner)) {
            long payout = Math.round(betAmount * 1.95d);
            return new BetSettlement(payout, "WON");
        }

        return new BetSettlement(0L, "LOST");
    }

    private String drawCard() {
        String suit = SUITS[RANDOM.nextInt(SUITS.length)];
        String rank = RANKS[RANDOM.nextInt(RANKS.length)];
        return suit + rank;
    }

    private int cardBaccaratValue(String card) {
        String rank = card.substring(1);
        if ("A".equals(rank)) {
            return 1;
        }
        if ("10".equals(rank) || "J".equals(rank) || "Q".equals(rank) || "K".equals(rank)) {
            return 0;
        }
        return Integer.parseInt(rank);
    }

    private int calcBaccaratScore(List<String> cards) {
        int sum = 0;
        for (String card : cards) {
            sum += cardBaccaratValue(card);
        }
        return sum % 10;
    }

    private boolean shouldBankerDraw(int bankerScore, int p3) {
        switch (bankerScore) {
            case 0:
            case 1:
            case 2:
                return true;
            case 3:
                return p3 != 8;
            case 4:
                return p3 >= 2 && p3 <= 7;
            case 5:
                return p3 >= 4 && p3 <= 7;
            case 6:
                return p3 == 6 || p3 == 7;
            default:
                return false;
        }
    }

    // ==================== 2. ROULETTE ====================

    private Map<String, Object> playRoulette() {
        int winningNumber = RANDOM.nextInt(37); // 0 ~ 36
        String color;
        if (winningNumber == 0) {
            color = "GREEN";
        } else if (RED_NUMBERS.contains(winningNumber)) {
            color = "RED";
        } else {
            color = "BLACK";
        }

        String parity = (winningNumber == 0) ? "ZERO" : (winningNumber % 2 == 0 ? "EVEN" : "ODD");
        int dozen = (winningNumber == 0) ? 0 : ((winningNumber - 1) / 12 + 1);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("winningNumber", winningNumber);
        result.put("color", color);
        result.put("parity", parity);
        result.put("dozen", dozen);
        return result;
    }

    private BetSettlement evaluateRoulette(String opt, long betAmount, Map<String, Object> result) {
        int num = ((Number) result.get("winningNumber")).intValue();
        String color = String.valueOf(result.get("color"));

        if (opt.startsWith("NUM_")) {
            int chosen = Integer.parseInt(opt.substring(4));
            return (num == chosen)
                    ? new BetSettlement(betAmount * 36L, "WON")
                    : new BetSettlement(0L, "LOST");
        }

        if (num == 0) {
            return new BetSettlement(0L, "LOST");
        }

        if ("RED".equals(opt) || "BLACK".equals(opt)) {
            return opt.equals(color)
                    ? new BetSettlement(betAmount * 2L, "WON")
                    : new BetSettlement(0L, "LOST");
        }
        if ("EVEN".equals(opt)) {
            return (num % 2 == 0)
                    ? new BetSettlement(betAmount * 2L, "WON")
                    : new BetSettlement(0L, "LOST");
        }
        if ("ODD".equals(opt)) {
            return (num % 2 == 1)
                    ? new BetSettlement(betAmount * 2L, "WON")
                    : new BetSettlement(0L, "LOST");
        }
        if ("LOW".equals(opt)) {
            return (num >= 1 && num <= 18)
                    ? new BetSettlement(betAmount * 2L, "WON")
                    : new BetSettlement(0L, "LOST");
        }
        if ("HIGH".equals(opt)) {
            return (num >= 19 && num <= 36)
                    ? new BetSettlement(betAmount * 2L, "WON")
                    : new BetSettlement(0L, "LOST");
        }
        if ("DOZEN_1".equals(opt)) {
            return (num >= 1 && num <= 12)
                    ? new BetSettlement(betAmount * 3L, "WON")
                    : new BetSettlement(0L, "LOST");
        }
        if ("DOZEN_2".equals(opt)) {
            return (num >= 13 && num <= 24)
                    ? new BetSettlement(betAmount * 3L, "WON")
                    : new BetSettlement(0L, "LOST");
        }
        if ("DOZEN_3".equals(opt)) {
            return (num >= 25 && num <= 36)
                    ? new BetSettlement(betAmount * 3L, "WON")
                    : new BetSettlement(0L, "LOST");
        }

        return new BetSettlement(0L, "LOST");
    }

    // ==================== 3. SLOT ====================

    private Map<String, Object> playSlot() {
        List<String> reels = Arrays.asList(spinSymbol(), spinSymbol(), spinSymbol());
        String r1 = reels.get(0);
        String r2 = reels.get(1);
        String r3 = reels.get(2);

        long multiplier = 0L;
        String outcomeLabel = "MISS";

        if (r1.equals(r2) && r2.equals(r3)) {
            switch (r1) {
                case "SEVEN":
                    multiplier = 50L;
                    outcomeLabel = "JACKPOT_777";
                    break;
                case "DIAMOND":
                    multiplier = 20L;
                    outcomeLabel = "TRIPLE_DIAMOND";
                    break;
                case "BELL":
                    multiplier = 12L;
                    outcomeLabel = "TRIPLE_BELL";
                    break;
                case "BAR":
                    multiplier = 8L;
                    outcomeLabel = "TRIPLE_BAR";
                    break;
                case "LEMON":
                    multiplier = 5L;
                    outcomeLabel = "TRIPLE_LEMON";
                    break;
                default:
                    multiplier = 3L;
                    outcomeLabel = "TRIPLE_CHERRY";
                    break;
            }
        } else {
            int sevenCount = countSymbol(reels, "SEVEN");
            int cherryCount = countSymbol(reels, "CHERRY");
            if (sevenCount == 2) {
                multiplier = 3L;
                outcomeLabel = "PAIR_SEVEN";
            } else if (cherryCount == 2) {
                multiplier = 2L;
                outcomeLabel = "PAIR_CHERRY";
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("reels", reels);
        result.put("multiplier", multiplier);
        result.put("outcomeLabel", outcomeLabel);
        return result;
    }

    private BetSettlement evaluateSlot(long betAmount, Map<String, Object> result) {
        long multiplier = ((Number) result.get("multiplier")).longValue();
        if (multiplier > 0) {
            return new BetSettlement(betAmount * multiplier, "WON");
        }
        return new BetSettlement(0L, "LOST");
    }

    private String spinSymbol() {
        int roll = RANDOM.nextInt(100);
        int cumulative = 0;
        for (int i = 0; i < SLOT_SYMBOLS.length; i++) {
            cumulative += SLOT_WEIGHTS[i];
            if (roll < cumulative) {
                return SLOT_SYMBOLS[i];
            }
        }
        return SLOT_SYMBOLS[0];
    }

    private int countSymbol(List<String> reels, String target) {
        int count = 0;
        for (String symbol : reels) {
            if (target.equals(symbol)) {
                count++;
            }
        }
        return count;
    }
}