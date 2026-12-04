-- Aureum Casino MySQL 8.0 Schema
CREATE DATABASE IF NOT EXISTS casino
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE casino;

-- 1. VIP 등급 마스터 (큰손/하이롤러 확장용)
CREATE TABLE IF NOT EXISTS vip_tiers (
    tier_level           INT           PRIMARY KEY COMMENT '1:BRONZE, 2:SILVER, 3:GOLD, 4:VIP, 5:WHALE',
    tier_code            VARCHAR(20)   NOT NULL UNIQUE,
    tier_name            VARCHAR(50)   NOT NULL,
    min_wagered          BIGINT        NOT NULL DEFAULT 0 COMMENT '승급 기준 누적 베팅 칩',
    daily_bonus_chips    BIGINT        NOT NULL DEFAULT 1000 COMMENT '일일 출석/리필 보너스',
    bet_limit_multiplier DECIMAL(4,2)  NOT NULL DEFAULT 1.00 COMMENT '최대 베팅 한도 배수',
    badge_color          VARCHAR(20)   NULL COMMENT 'UI 표시용 HEX 컬러'
) ENGINE=InnoDB;

-- 2. 회원 테이블
CREATE TABLE IF NOT EXISTS users (
    user_id        BIGINT        AUTO_INCREMENT PRIMARY KEY,
    email          VARCHAR(100)  NOT NULL UNIQUE,
    password_hash  VARCHAR(255)  NOT NULL,
    nickname       VARCHAR(30)   NOT NULL UNIQUE,
    role           VARCHAR(20)   NOT NULL DEFAULT 'USER' COMMENT 'USER, ADMIN',
    chip_balance   BIGINT        NOT NULL DEFAULT 10000 COMMENT '현재 보유 칩',
    total_wagered  BIGINT        NOT NULL DEFAULT 0 COMMENT '누적 베팅액 (VIP/큰손 기준)',
    total_profit   BIGINT        NOT NULL DEFAULT 0 COMMENT '누적 순수익 (랭킹 기준)',
    vip_tier_level INT           NOT NULL DEFAULT 1,
    status         VARCHAR(20)   NOT NULL DEFAULT 'ACTIVE' COMMENT 'ACTIVE, SUSPENDED, DELETED',
    last_login_at  DATETIME      NULL,
    created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_users_vip_tier FOREIGN KEY (vip_tier_level) REFERENCES vip_tiers(tier_level),
    INDEX idx_users_wagered (total_wagered DESC),
    INDEX idx_users_balance (chip_balance DESC),
    INDEX idx_users_profit  (total_profit DESC)
) ENGINE=InnoDB;

-- 3. 게임 마스터 (신규 게임 확장용)
CREATE TABLE IF NOT EXISTS games (
    game_code       VARCHAR(30)  PRIMARY KEY COMMENT 'BACCARAT, ROULETTE, SLOT, BLACKJACK 등',
    game_name       VARCHAR(50)  NOT NULL,
    default_min_bet BIGINT       NOT NULL DEFAULT 100,
    default_max_bet BIGINT       NOT NULL DEFAULT 100000,
    max_seats       TINYINT      NOT NULL DEFAULT 6 COMMENT '테이블당 최대 착석 인원',
    rules_config    JSON         NULL COMMENT '배당률, 타이머(초) 등 게임별 설정값',
    is_active       TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- 4. 멀티플레이어 방 / 테이블 (초대 코드 & VIP 룸 지원)
CREATE TABLE IF NOT EXISTS rooms (
    room_id            BIGINT       AUTO_INCREMENT PRIMARY KEY,
    game_code          VARCHAR(30)  NOT NULL,
    host_user_id       BIGINT       NULL COMMENT 'NULL이면 시스템 상시 운영 로비 테이블',
    room_name          VARCHAR(60)  NOT NULL,
    invite_code        VARCHAR(16)  NULL UNIQUE COMMENT '초대 코드 (예: AUR-7X9K)',
    is_private         TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '0:공개, 1:초대코드 전용',
    required_vip_level INT          NOT NULL DEFAULT 1 COMMENT '입장 최소 VIP 등급',
    min_bet            BIGINT       NOT NULL DEFAULT 100,
    max_bet            BIGINT       NOT NULL DEFAULT 100000,
    max_players        TINYINT      NOT NULL DEFAULT 6,
    status             VARCHAR(20)  NOT NULL DEFAULT 'OPEN' COMMENT 'OPEN, PLAYING, CLOSED',
    created_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    closed_at          DATETIME     NULL,

    CONSTRAINT fk_rooms_game FOREIGN KEY (game_code) REFERENCES games(game_code),
    CONSTRAINT fk_rooms_host FOREIGN KEY (host_user_id) REFERENCES users(user_id),
    CONSTRAINT fk_rooms_vip  FOREIGN KEY (required_vip_level) REFERENCES vip_tiers(tier_level),
    INDEX idx_rooms_status_game (status, game_code, is_private)
) ENGINE=InnoDB;

-- 5. 방 참여자 및 착석 정보
CREATE TABLE IF NOT EXISTS room_participants (
    participant_id BIGINT     AUTO_INCREMENT PRIMARY KEY,
    room_id        BIGINT     NOT NULL,
    user_id        BIGINT     NOT NULL,
    seat_no        TINYINT    NULL COMMENT '착석 좌석 번호 (NULL이면 관전자)',
    is_active      TINYINT(1) NOT NULL DEFAULT 1 COMMENT '현재 접속/착석 여부',
    joined_at      DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    left_at        DATETIME   NULL,

    CONSTRAINT fk_rp_room FOREIGN KEY (room_id) REFERENCES rooms(room_id),
    CONSTRAINT fk_rp_user FOREIGN KEY (user_id) REFERENCES users(user_id),
    INDEX idx_rp_room_active (room_id, is_active),
    INDEX idx_rp_user_active (user_id, is_active)
) ENGINE=InnoDB;

-- 6. 게임 라운드 (공용 테이블 1판 단위)
CREATE TABLE IF NOT EXISTS game_rounds (
    round_id     BIGINT      AUTO_INCREMENT PRIMARY KEY,
    room_id      BIGINT      NOT NULL,
    game_code    VARCHAR(30) NOT NULL,
    round_no     BIGINT      NOT NULL COMMENT '방 내부 회차 번호',
    status       VARCHAR(20) NOT NULL DEFAULT 'BETTING' COMMENT 'BETTING, DEALING, SETTLED, CANCELLED',
    result_data  JSON        NULL COMMENT '게임별 결과 JSON (카드 패, 룰렛 번호, 슬롯 심볼 등)',
    started_at   DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    settled_at   DATETIME    NULL,

    CONSTRAINT fk_rounds_room FOREIGN KEY (room_id) REFERENCES rooms(room_id),
    CONSTRAINT fk_rounds_game FOREIGN KEY (game_code) REFERENCES games(game_code),
    UNIQUE KEY uk_room_round (room_id, round_no),
    INDEX idx_rounds_room_started (room_id, started_at DESC)
) ENGINE=InnoDB;

-- 7. 개별 베팅 및 정산 내역
CREATE TABLE IF NOT EXISTS bets (
    bet_id        BIGINT      AUTO_INCREMENT PRIMARY KEY,
    round_id      BIGINT      NOT NULL,
    user_id       BIGINT      NOT NULL,
    bet_option    VARCHAR(50) NOT NULL COMMENT 'PLAYER, BANKER, TIE, RED, NUM_17, SPIN 등',
    bet_meta      JSON        NULL COMMENT '복합 베팅 상세 정보(필요 시)',
    bet_amount    BIGINT      NOT NULL,
    payout_amount BIGINT      NOT NULL DEFAULT 0 COMMENT '당첨 시 지급 총액 (원금 포함)',
    net_profit    BIGINT      NOT NULL DEFAULT 0 COMMENT 'payout_amount - bet_amount',
    status        VARCHAR(20) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING, WON, LOST, PUSH, REFUNDED',
    created_at    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_bets_round FOREIGN KEY (round_id) REFERENCES game_rounds(round_id),
    CONSTRAINT fk_bets_user  FOREIGN KEY (user_id)  REFERENCES users(user_id),
    INDEX idx_bets_user_created (user_id, created_at DESC),
    INDEX idx_bets_round (round_id)
) ENGINE=InnoDB;

-- 8. 칩 변동 원장 (환전소, 베팅, 당첨, 보너스 통합 로그)
CREATE TABLE IF NOT EXISTS chip_transactions (
    tx_id          BIGINT       AUTO_INCREMENT PRIMARY KEY,
    user_id        BIGINT       NOT NULL,
    tx_type        VARCHAR(30)  NOT NULL COMMENT 'CHARGE, EXCHANGE, BET, WIN, REFUND, VIP_BONUS, SHOP_BUY',
    amount         BIGINT       NOT NULL COMMENT '변동량 (+입금/당첨, -베팅/구매)',
    balance_before BIGINT       NOT NULL,
    balance_after  BIGINT       NOT NULL,
    ref_type       VARCHAR(30)  NULL COMMENT 'BET, ROOM, ITEM, EXCHANGE_DESK 등',
    ref_id         BIGINT       NULL COMMENT '연관 테이블 PK',
    memo           VARCHAR(255) NULL,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_tx_user FOREIGN KEY (user_id) REFERENCES users(user_id),
    INDEX idx_tx_user_created (user_id, created_at DESC),
    INDEX idx_tx_type_created (tx_type, created_at DESC)
) ENGINE=InnoDB;

-- 9. 3D 손 모델 / 악세서리 / 칩 스킨 마스터 & 인벤토리
CREATE TABLE IF NOT EXISTS items (
    item_id            BIGINT       AUTO_INCREMENT PRIMARY KEY,
    item_code          VARCHAR(50)  NOT NULL UNIQUE COMMENT 'HAND_GOLD_GLOVE, WATCH_ROLEX_GOLD 등',
    item_name          VARCHAR(80)  NOT NULL,
    slot_type          VARCHAR(30)  NOT NULL COMMENT 'HAND_SKIN, WATCH, RING, CHIP_SKIN, TITLE',
    required_vip_level INT          NOT NULL DEFAULT 1 COMMENT '구매/착용 최소 VIP 등급',
    price_chips        BIGINT       NOT NULL DEFAULT 0,
    asset_url          VARCHAR(255) NULL COMMENT 'Three.js GLTF/GLB 3D 모델 경로',
    is_active          TINYINT(1)   NOT NULL DEFAULT 1,

    CONSTRAINT fk_items_vip FOREIGN KEY (required_vip_level) REFERENCES vip_tiers(tier_level)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_inventory (
    inventory_id BIGINT     AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT     NOT NULL,
    item_id      BIGINT     NOT NULL,
    is_equipped  TINYINT(1) NOT NULL DEFAULT 0 COMMENT '현재 3D 모델에 장착 중인지 여부',
    acquired_at  DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_inv_user FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT fk_inv_item FOREIGN KEY (item_id) REFERENCES items(item_id),
    UNIQUE KEY uk_user_item (user_id, item_id),
    INDEX idx_inv_user_equipped (user_id, is_equipped)
) ENGINE=InnoDB;

-- 10. 유저별 게임 전적 집계 & 랭킹 스냅샷
CREATE TABLE IF NOT EXISTS user_game_stats (
    user_id        BIGINT      NOT NULL,
    game_code      VARCHAR(30) NOT NULL,
    total_plays    BIGINT      NOT NULL DEFAULT 0,
    win_count      BIGINT      NOT NULL DEFAULT 0,
    total_wagered  BIGINT      NOT NULL DEFAULT 0,
    total_payout   BIGINT      NOT NULL DEFAULT 0,
    max_single_win BIGINT      NOT NULL DEFAULT 0 COMMENT '단일 판 최고 당첨금',
    updated_at     DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, game_code),
    CONSTRAINT fk_stats_user FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT fk_stats_game FOREIGN KEY (game_code) REFERENCES games(game_code)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ranking_snapshots (
    snapshot_id   BIGINT      AUTO_INCREMENT PRIMARY KEY,
    period_type   VARCHAR(20) NOT NULL COMMENT 'DAILY, WEEKLY, ALL_TIME',
    metric_type   VARCHAR(20) NOT NULL COMMENT 'PROFIT(수익왕), WAGERED(큰손), BALANCE(자산왕)',
    period_key    VARCHAR(20) NOT NULL COMMENT '예: 2026-12-04, 2026-W49, ALL',
    rank_no       INT         NOT NULL,
    user_id       BIGINT      NOT NULL,
    score_value   BIGINT      NOT NULL,
    calculated_at DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_rank_user FOREIGN KEY (user_id) REFERENCES users(user_id),
    UNIQUE KEY uk_ranking_entry (period_type, metric_type, period_key, rank_no),
    INDEX idx_rank_lookup (period_type, metric_type, period_key, rank_no)
) ENGINE=InnoDB;
