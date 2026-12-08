package com.project.casino.service.game.baccarat;
import java.util.*;
import com.project.casino.service.GameEngine.BetSettlement;
import static com.project.casino.service.game.common.GameRandom.RANDOM;
import static com.project.casino.service.game.common.CardDraw.drawCard;
public final class BaccaratRules {

    public Map<String, Object> playBaccarat() {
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

    public BetSettlement evaluateBaccarat(String opt, long betAmount, Map<String, Object> result) {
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
}