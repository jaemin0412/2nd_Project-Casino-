package com.project.casino.service.game.slot;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

final class SlotFreeSpinRules {
    private static final int FREE_SPIN_COUNT = 3;
    private static final int REQUIRED_BELLS = 2;

    private SlotFreeSpinRules() {}

    static Map<String, Object> play(Supplier<Map<String, Object>> spin) {
        Map<String, Object> result = new LinkedHashMap<>(spin.get());
        List<?> reels = (List<?>) result.get("reels");
        long paidMultiplier = ((Number) result.get("multiplier")).longValue();
        List<Map<String, Object>> freeSpins = new ArrayList<>();
        long bonusMultiplier = 0;

        // Only the paid spin triggers a bonus. The three bonus spins cannot trigger another one.
        if (Collections.frequency(reels, "BELL") >= REQUIRED_BELLS) {
            for (int index = 0; index < FREE_SPIN_COUNT; index++) {
                Map<String, Object> freeSpin = spin.get();
                freeSpins.add(freeSpin);
                bonusMultiplier += ((Number) freeSpin.get("multiplier")).longValue();
            }
        }

        result.put("variant", "FREE_SPINS");
        result.put("freeSpins", freeSpins);
        result.put("bonusMultiplier", bonusMultiplier);
        result.put("multiplier", paidMultiplier + bonusMultiplier);
        return result;
    }
}
