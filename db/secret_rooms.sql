-- Secret room keys and one permanent fragment receipt per user per Seoul calendar day.
INSERT IGNORE INTO items (item_code,item_name,slot_type,required_vip_level,price_chips,is_active)
VALUES ('KEY_BG','BG 열쇠','SECRET_KEY',1,0,1),
       ('KEY_JM','JM 열쇠','SECRET_KEY',1,0,1),
       ('KEY_JS','JS 열쇠','SECRET_KEY',1,0,1);

CREATE TABLE IF NOT EXISTS secret_key_fragments (
  user_id BIGINT NOT NULL,
  earned_date DATE NOT NULL,
  key_code VARCHAR(50) NOT NULL,
  earned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, earned_date),
  KEY idx_secret_fragments_user_key (user_id, key_code),
  CONSTRAINT fk_secret_fragments_user FOREIGN KEY (user_id) REFERENCES users(user_id)
) ENGINE=InnoDB;
