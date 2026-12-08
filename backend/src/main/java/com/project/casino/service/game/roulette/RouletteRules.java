package com.project.casino.service.game.roulette;
import java.util.*;
import com.project.casino.service.GameEngine.BetSettlement;
import static com.project.casino.service.game.common.GameRandom.RANDOM;
import static com.project.casino.service.game.common.CardDraw.drawCard;
public final class RouletteRules {
    private static final Set<Integer> RED_NUMBERS = new HashSet<>(Arrays.asList(
            1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36
    ));
    public Map<String, Object> playRoulette() {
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

    public BetSettlement evaluateRoulette(String opt, long betAmount, Map<String, Object> result) {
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
}