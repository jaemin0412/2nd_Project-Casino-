package com.project.casino.service.game.common;
import static com.project.casino.service.game.common.GameRandom.RANDOM;
public final class CardDraw {
    private static final String[] SUITS = {"S", "H", "D", "C"};
    private static final String[] RANKS = {"A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"};
    public static String drawCard() {
        String suit = SUITS[RANDOM.nextInt(SUITS.length)];
        String rank = RANKS[RANDOM.nextInt(RANKS.length)];
        return suit + rank;
    }
private CardDraw() {}
}