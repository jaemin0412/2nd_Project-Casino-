package com.project.casino.service.game.slot;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.IntSupplier;
import java.util.function.Supplier;

import com.project.casino.service.GameEngine.BetSettlement;

import static com.project.casino.service.game.common.GameRandom.RANDOM;

final class SlotHoldSpinRules {
    static final String VARIANT = "HOLD_AND_SPIN";
    private static final int ROWS = 3;
    private static final int REELS = 5;
    private static final int COINS_TO_TRIGGER = 6;
    private static final int RESPINS = 3;
    private static final int[] COIN_MULTIPLIERS = {1, 1, 2, 2, 3, 5};

    private SlotHoldSpinRules() {}

    static Map<String, Object> play(Supplier<String> spinSymbol) {
        return play(spinSymbol, () -> rollCoin(18), () -> rollCoin(12));
    }

    static Map<String, Object> play(Supplier<String> spinSymbol, IntSupplier baseCoin, IntSupplier respinCoin) {
        List<List<String>> grid = new ArrayList<>();
        List<Integer> coins = new ArrayList<>();
        for (int row = 0; row < ROWS; row++) {
            List<String> symbols = new ArrayList<>();
            for (int reel = 0; reel < REELS; reel++) {
                int coin = baseCoin.getAsInt();
                coins.add(coin);
                symbols.add(coin > 0 ? "COIN" : spinSymbol.get());
            }
            grid.add(symbols);
        }

        Map<String, Object> result = new LinkedHashMap<>(SlotMultilineRules.evaluateGrid(grid));
        result.put("variant", VARIANT);
        if (coins.stream().filter(value -> value > 0).count() >= COINS_TO_TRIGGER) {
            result.put("holdSpin", playBonus(coins, respinCoin));
        }
        return result;
    }

    private static Map<String, Object> playBonus(List<Integer> initialCoins, IntSupplier respinCoin) {
        List<Integer> coins = new ArrayList<>(initialCoins);
        List<Map<String, Object>> frames = new ArrayList<>();
        int remaining = RESPINS;
        while (remaining > 0 && coins.contains(0)) {
            boolean newCoin = false;
            for (int cell = 0; cell < coins.size(); cell++) {
                if (coins.get(cell) != 0) continue;
                int value = respinCoin.getAsInt();
                coins.set(cell, value);
                newCoin |= value > 0;
            }
            remaining = coins.contains(0) ? (newCoin ? RESPINS : remaining - 1) : 0;
            frames.add(Map.of("coins", List.copyOf(coins), "remaining", remaining));
        }
        int coinMultiplier = coins.stream().mapToInt(Integer::intValue).sum();
        return Map.of("initialCoins", List.copyOf(initialCoins),
                "initialRemaining", RESPINS, "frames", frames, "coinMultiplier", coinMultiplier);
    }

    static BetSettlement settle(long betAmount, Map<String, Object> result) {
        long payout = SlotMultilineRules.settle(betAmount, result).getPayoutAmount();
        if (result.get("holdSpin") instanceof Map) {
            Map<?, ?> bonus = (Map<?, ?>) result.get("holdSpin");
            long multiplier = ((Number) bonus.get("coinMultiplier")).longValue();
            payout = Math.addExact(payout, Math.multiplyExact(betAmount, multiplier));
        }
        return new BetSettlement(payout, payout > 0 ? "WON" : "LOST");
    }

    private static int rollCoin(int chancePercent) {
        return RANDOM.nextInt(100) < chancePercent
                ? COIN_MULTIPLIERS[RANDOM.nextInt(COIN_MULTIPLIERS.length)]
                : 0;
    }
}
