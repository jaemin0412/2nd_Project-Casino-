package com.project.casino.service.game.slot;
import java.util.*;
import com.project.casino.service.GameEngine.BetSettlement;
import static com.project.casino.service.game.common.GameRandom.RANDOM;
import static com.project.casino.service.game.common.CardDraw.drawCard;
public final class SlotRules {
    private static final String[] SLOT_SYMBOLS = {"CHERRY", "LEMON", "BAR", "BELL", "DIAMOND", "SEVEN"};
    private static final int[] SLOT_WEIGHTS = {30, 25, 18, 13, 9, 5};
    public Map<String, Object> playSlot() {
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

    public Map<String, Object> playMultiline() {
        return SlotMultilineRules.play(this::spinSymbol);
    }

    public Map<String, Object> playFreeSpins() {
        return SlotFreeSpinRules.play(this::playSlot);
    }

    public Map<String, Object> playHoldAndSpin() {
        return SlotHoldSpinRules.play(this::spinSymbol);
    }

    public BetSettlement evaluateSlot(long betAmount, Map<String, Object> result) {
        if (SlotMultilineRules.VARIANT.equals(result.get("variant"))) {
            return SlotMultilineRules.settle(betAmount, result);
        }
        if (SlotHoldSpinRules.VARIANT.equals(result.get("variant"))) {
            return SlotHoldSpinRules.settle(betAmount, result);
        }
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