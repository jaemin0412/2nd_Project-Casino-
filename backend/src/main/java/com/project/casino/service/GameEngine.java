package com.project.casino.service;

import java.util.Map;

import org.springframework.stereotype.Component;

import com.project.casino.service.game.baccarat.BaccaratRules;
import com.project.casino.service.game.roulette.RouletteRules;
import com.project.casino.service.game.slot.SlotRules;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

@Component
public class GameEngine {
    private final SlotRules slotRules = new SlotRules();
    private final RouletteRules rouletteRules = new RouletteRules();
    private final BaccaratRules baccaratRules = new BaccaratRules();

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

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

        if ("POKER".equals(code)) { if(!"ESCROW".equalsIgnoreCase(betOption))throw new IllegalArgumentException("Use shared poker escrow");return "ESCROW"; }
        if ("BLACKJACK".equals(code)) {
            if (!"HAND".equalsIgnoreCase(betOption)) throw new IllegalArgumentException("Use blackjack hand betting");
            return "HAND";
        }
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
        return generateRoundOutcome(gameCode, null);
    }

    RoundOutcome generateRoundOutcome(String gameCode, String slotMachineId) {
        String code = gameCode.trim().toUpperCase();
        Map<String, Object> resultMap;

        if ("BACCARAT".equals(code)) {
            resultMap = baccaratRules.playBaccarat();
        } else if ("ROULETTE".equals(code)) {
            resultMap = rouletteRules.playRoulette();
        } else if ("SLOT".equals(code)) {
            if ("slot-right-1".equals(slotMachineId)) {
                resultMap = slotRules.playMultiline();
            } else if ("slot-right-2".equals(slotMachineId)) {
                resultMap = slotRules.playFreeSpins();
            } else if ("slot-right-3".equals(slotMachineId)) {
                resultMap = slotRules.playHoldAndSpin();
            } else {
                resultMap = slotRules.playSlot();
            }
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
            return baccaratRules.evaluateBaccarat(opt, betAmount, result);
        } else if ("ROULETTE".equals(code)) {
            return rouletteRules.evaluateRoulette(opt, betAmount, result);
        } else if ("SLOT".equals(code)) {
            return slotRules.evaluateSlot(betAmount, result);
        }

        throw new IllegalArgumentException("지원하지 않는 게임 코드입니다: " + code);
    }

}