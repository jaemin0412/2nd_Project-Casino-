-- Apply once to the existing casino database. No table drops or balance changes.
USE casino;
INSERT IGNORE INTO games (game_code, game_name, default_min_bet, default_max_bet, max_seats, rules_config)
VALUES ('BLACKJACK', 'Aureum Blackjack', 100, 100000, 6,
 '{"decks":6,"bettingSeconds":25,"turnSeconds":15,"resultSeconds":8,"dealerStandsSoft17":true,"blackjackPayout":1.5,"maxHands":2,"doubleAfterSplit":true}');
