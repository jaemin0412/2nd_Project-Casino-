ALTER TABLE casino.users
    ADD COLUMN credential_version BIGINT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS casino.account_recovery (
    user_id BIGINT PRIMARY KEY,
    purpose VARCHAR(16) NOT NULL,
    code_hash BINARY(32) NULL,
    code_expires_ms BIGINT NOT NULL DEFAULT 0,
    failed_attempts INT NOT NULL DEFAULT 0,
    ticket_hash BINARY(32) NULL,
    ticket_expires_ms BIGINT NOT NULL DEFAULT 0,
    last_sent_ms BIGINT NOT NULL,
    window_start_ms BIGINT NOT NULL,
    sent_count INT NOT NULL,
    CONSTRAINT fk_account_recovery_user
        FOREIGN KEY (user_id) REFERENCES casino.users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;
