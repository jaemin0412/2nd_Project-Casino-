USE casino;

-- VIP 등급 초기 데이터
INSERT IGNORE INTO vip_tiers (tier_level, tier_code, tier_name, min_wagered, daily_bonus_chips, bet_limit_multiplier, badge_color) VALUES
(1, 'BRONZE', 'Bronze Lounge',  0,          1000,   1.00, '#CD7F32'),
(2, 'SILVER', 'Silver Member',  100000,     3000,   2.00, '#C0C0C0'),
(3, 'GOLD',   'Gold Member',    500000,     10000,  5.00, '#D4AF37'),
(4, 'VIP',    'Aureum VIP',     2000000,    30000,  10.00, '#9B59B6'),
(5, 'WHALE',  'High Roller',    10000000,   100000, 50.00, '#E74C3C');

-- 1차 초안 게임 3종 등록
INSERT IGNORE INTO games (game_code, game_name, default_min_bet, default_max_bet, max_seats, rules_config) VALUES
('BACCARAT', 'Baccarat', 100, 50000, 6, '{"bettingSeconds": 15, "payouts": {"PLAYER": 2.0, "BANKER": 1.95, "TIE": 9.0}}'),
('ROULETTE', 'European Roulette', 100, 50000, 8, '{"bettingSeconds": 20, "zeroCount": 1}'),
('SLOT',     'Golden 7 Slot', 50, 10000, 1, '{"reels": 3, "jackpotMultiplier": 50}');

-- 3D 손 모델 / 악세서리 샘플
INSERT IGNORE INTO items (item_code, item_name, slot_type, required_vip_level, price_chips, asset_url) VALUES
('HAND_DEFAULT',    'Classic Hand',        'HAND_SKIN', 1, 0,      '/assets/3d/hands/default.glb'),
('GLOVE_VELVET',    'Black Velvet Gloves', 'HAND_SKIN', 2, 25000,  '/assets/3d/hands/velvet_glove.glb'),
('WATCH_AUREUM',    'Aureum Gold Watch',   'WATCH',     4, 200000, '/assets/3d/accessories/gold_watch.glb'),
('RING_DIAMOND',    'High Roller Signet',  'RING',      5, 500000, '/assets/3d/accessories/diamond_ring.glb');

-- Shared blackjack table registration (idempotent).
INSERT IGNORE INTO games (game_code, game_name, default_min_bet, default_max_bet, max_seats, rules_config)
VALUES ('BLACKJACK', 'Aureum Blackjack', 100, 100000, 6,
 '{"decks":6,"bettingSeconds":25,"turnSeconds":15,"resultSeconds":8,"dealerStandsSoft17":true,"blackjackPayout":1.5,"maxHands":2,"doubleAfterSplit":true}');

-- Shared poker registration. Existing games and wallets are preserved.
INSERT IGNORE INTO games(game_code,game_name,default_min_bet,default_max_bet,max_seats,rules_config)
VALUES('POKER','Emerald Poker',100,20000,8,'{"smallBlind":100,"bigBlind":200,"buyInCap":20000,"soloDealer":true,"multiplayerHoldem":true}');

UPDATE games SET rules_config='{"variant":"no_limit_holdem","smallBlind":100,"bigBlind":200,"buyInCap":20000,"decisionSeconds":25,"soloDealer":true,"switchMode":"between_hands"}' WHERE game_code='POKER';
