-- Shared poker registration. Existing games and wallets are preserved.
INSERT IGNORE INTO games(game_code,game_name,default_min_bet,default_max_bet,max_seats,rules_config)
VALUES('POKER','Emerald Poker',100,20000,8,'{"smallBlind":100,"bigBlind":200,"buyInCap":20000,"soloDealer":true,"multiplayerHoldem":true}');

UPDATE games SET rules_config='{"variant":"no_limit_holdem","smallBlind":100,"bigBlind":200,"buyInCap":20000,"decisionSeconds":25,"soloDealer":true,"switchMode":"between_hands"}' WHERE game_code='POKER';
