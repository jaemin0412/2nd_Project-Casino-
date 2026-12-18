-- Existing items and user_inventory tables are reused.
-- Run after base_table.sql and input_data.sql.
INSERT IGNORE INTO items
    (item_code, item_name, slot_type, required_vip_level, price_chips, asset_url, is_active)
VALUES
    ('IRONMAN', '아이언맨', 'CHARACTER_SKIN', 1, 50000, '/models/skins/ironman.glb', 1);