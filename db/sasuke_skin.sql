-- 기존 items 테이블에 사스케 상품 추가 (아이언맨과 동일 가격)
INSERT IGNORE INTO items (item_code, item_name, slot_type, required_vip_level, price_chips, asset_url, is_active)
VALUES ('SASUKE', '사스케', 'CHARACTER_SKIN', 1, 50000, '/models/skins/sasuke.glb', 1);
