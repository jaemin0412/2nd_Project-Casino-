package com.project.casino.service.game.slot;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

import com.project.casino.service.GameEngine.BetSettlement;

final class SlotMultilineRules {
    static final String VARIANT = "MULTILINE_5";
    private static final int REEL_COUNT = 5;
    private static final int ROW_COUNT = 3;
    private static final int[][] PAYLINES = {
        {0, 0, 0, 0, 0}, {1, 1, 1, 1, 1}, {2, 2, 2, 2, 2},
        {0, 1, 2, 1, 0}, {2, 1, 0, 1, 2},
    };
    private static final int[] MULTIPLIERS = {0, 0, 0, 5, 15, 50};

    private SlotMultilineRules() {}

    static Map<String, Object> play(Supplier<String> spinSymbol) {
        List<List<String>> grid = new ArrayList<>();
        for (int row = 0; row < ROW_COUNT; row++) {
            List<String> symbols = new ArrayList<>();
            for (int reel = 0; reel < REEL_COUNT; reel++) symbols.add(spinSymbol.get());
            grid.add(symbols);
        }
        return evaluateGrid(grid);
    }

    // A line only wins if the match starts at the leftmost reel.
    static Map<String, Object> evaluateGrid(List<List<String>> grid) {
        List<Map<String, Object>> wins = new ArrayList<>();
        int totalMultiplier = 0;
        for (int lineIndex = 0; lineIndex < PAYLINES.length; lineIndex++) {
            int[] rows = PAYLINES[lineIndex];
            String symbol = grid.get(rows[0]).get(0);
            if ("COIN".equals(symbol)) continue;
            int matched = 1;
            while (matched < REEL_COUNT && symbol.equals(grid.get(rows[matched]).get(matched))) {
                matched++;
            }
            int multiplier = MULTIPLIERS[matched];
            if (multiplier == 0) continue;
            wins.add(Map.of("line", lineIndex + 1, "rows", rows.clone(),
                    "symbol", symbol, "matched", matched, "multiplier", multiplier));
            totalMultiplier += multiplier;
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("variant", VARIANT);
        result.put("reels", grid.get(1));
        result.put("grid", grid);
        result.put("winningLines", wins);
        result.put("lineCount", PAYLINES.length);
        result.put("totalLineMultiplier", totalMultiplier);
        result.put("outcomeLabel", wins.isEmpty() ? "MISS" : "LINE_WIN");
        return result;
    }

    static BetSettlement settle(long betAmount, Map<String, Object> result) {
        long totalMultiplier = ((Number) result.get("totalLineMultiplier")).longValue();
        long payout = Math.multiplyExact(betAmount, totalMultiplier) / PAYLINES.length;
        return new BetSettlement(payout, payout > 0 ? "WON" : "LOST");
    }
}
