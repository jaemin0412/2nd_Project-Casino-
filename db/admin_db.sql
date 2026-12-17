USE casino;

-- 1) 관리자 감사 로그
CREATE TABLE IF NOT EXISTS admin_audit_logs (
    log_id       BIGINT       AUTO_INCREMENT PRIMARY KEY,
    admin_id     BIGINT       NOT NULL,
    action_type  VARCHAR(40)  NOT NULL,
    target_type  VARCHAR(30)  NULL,
    target_id    BIGINT       NULL,
    detail       TEXT         NULL,
    ip_address   VARCHAR(45)  NULL,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_admin FOREIGN KEY (admin_id) REFERENCES users(user_id),
    INDEX idx_audit_created (created_at DESC)
) ENGINE=InnoDB;

-- 2) 고객 문의
CREATE TABLE IF NOT EXISTS inquiries (
    inquiry_id   BIGINT       AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT       NOT NULL,users
    category     VARCHAR(30)  NOT NULL DEFAULT 'GENERAL',
    title        VARCHAR(120) NOT NULL,
    content      TEXT         NOT NULL,
    status       VARCHAR(20)  NOT NULL DEFAULT 'OPEN',
    admin_id     BIGINT       NULL,
    admin_reply  TEXT         NULL,
    replied_at   DATETIME     NULL,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_inq_user FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT fk_inq_admin FOREIGN KEY (admin_id) REFERENCES users(user_id),
    INDEX idx_inq_status (status, created_at DESC)
) ENGINE=InnoDB;

-- 3) 시스템 공지/배너 설정
CREATE TABLE IF NOT EXISTS system_notices (
    notice_id    BIGINT       AUTO_INCREMENT PRIMARY KEY,
    title        VARCHAR(120) NOT NULL,
    message      TEXT         NOT NULL,
    level        VARCHAR(20)  NOT NULL DEFAULT 'INFO',
    is_active    TINYINT(1)   NOT NULL DEFAULT 1,
    updated_by   BIGINT       NULL,
    updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_notice_admin FOREIGN KEY (updated_by) REFERENCES users(user_id)
) ENGINE=InnoDB;

-- 4) 카지노 2층 구역(Zone) 및 카메라 포커스 정보
CREATE TABLE IF NOT EXISTS casino_zones (
    zone_id         BIGINT        AUTO_INCREMENT PRIMARY KEY,
    zone_code       VARCHAR(30)   NOT NULL UNIQUE,
    zone_name       VARCHAR(60)   NOT NULL,
    floor_level     INT           NOT NULL DEFAULT 1,
    focus_x         DECIMAL(10,3) NOT NULL DEFAULT 0,
    focus_y         DECIMAL(10,3) NOT NULL DEFAULT 0,
    focus_z         DECIMAL(10,3) NOT NULL DEFAULT 0,
    camera_distance DECIMAL(10,3) NOT NULL DEFAULT 14,
    is_active       TINYINT(1)    NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- 5) 3D GLB 오브젝트 배치 정보
CREATE TABLE IF NOT EXISTS scene_placements (
    placement_id BIGINT        AUTO_INCREMENT PRIMARY KEY,
    zone_id      BIGINT        NOT NULL,
    room_id      BIGINT        NULL,
    object_name  VARCHAR(80)   NOT NULL,
    object_type  VARCHAR(30)   NOT NULL DEFAULT 'TABLE',
    glb_url      VARCHAR(255)  NOT NULL,
    pos_x        DECIMAL(10,3) NOT NULL DEFAULT 0,
    pos_y        DECIMAL(10,3) NOT NULL DEFAULT 0,
    pos_z        DECIMAL(10,3) NOT NULL DEFAULT 0,
    rot_x        DECIMAL(10,3) NOT NULL DEFAULT 0,
    rot_y        DECIMAL(10,3) NOT NULL DEFAULT 0,
    rot_z        DECIMAL(10,3) NOT NULL DEFAULT 0,
    scale_x      DECIMAL(10,3) NOT NULL DEFAULT 1,
    scale_y      DECIMAL(10,3) NOT NULL DEFAULT 1,
    scale_z      DECIMAL(10,3) NOT NULL DEFAULT 1,
    updated_by   BIGINT        NULL,
    updated_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_sp_zone FOREIGN KEY (zone_id) REFERENCES casino_zones(zone_id),
    CONSTRAINT fk_sp_room FOREIGN KEY (room_id) REFERENCES rooms(room_id),
    INDEX idx_sp_zone (zone_id)
) ENGINE=InnoDB;

-- 2층 구역 초기 샘플 데이터 (프로젝트 좌표에 맞게 수정해서 사용)
INSERT IGNORE INTO casino_zones (zone_code, zone_name, floor_level, focus_x, focus_y, focus_z, camera_distance) VALUES
('F1_MAIN_HALL', '1F 메인 홀', 1, 0, 0, 0, 18),
('F1_SLOT_ALLEY', '1F 슬롯 존', 1, -8, 0, 4, 12),
('F1_EXCHANGE', '1F 환전/라운지', 1, 8, 0, -4, 12),
('F2_VIP_LOUNGE', '2F VIP 라운지', 2, 0, 5, 0, 14),
('F2_POKER_ROOM', '2F 프라이빗 포커룸', 2, 7, 5, 5, 11);

-- 1) 관리자 활동 및 변경 감사 로그
CREATE TABLE IF NOT EXISTS admin_audit_logs (
    log_id       BIGINT       AUTO_INCREMENT PRIMARY KEY,
    admin_id     BIGINT       NOT NULL,
    action_type  VARCHAR(40)  NOT NULL COMMENT 'USER_STATUS, CHIP_ADJUST, LAYOUT_SAVE, INQUIRY_REPLY 등',
    target_type  VARCHAR(30)  NULL COMMENT 'USER, ROOM, GAME, LAYOUT, INQUIRY, NOTICE',
    target_id    BIGINT       NULL,
    detail       TEXT         NULL,
    ip_address   VARCHAR(45)  NULL,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_admin FOREIGN KEY (admin_id) REFERENCES users(user_id),
    INDEX idx_audit_created (created_at DESC)
) ENGINE=InnoDB;

-- 2) 고객 문의 및 관리자 답변
CREATE TABLE IF NOT EXISTS inquiries (
    inquiry_id   BIGINT       AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT       NOT NULL,
    category     VARCHAR(30)  NOT NULL DEFAULT 'GENERAL' COMMENT 'ACCOUNT, CHIP, GAME, GENERAL',
    title        VARCHAR(120) NOT NULL,
    content      TEXT         NOT NULL,
    status       VARCHAR(20)  NOT NULL DEFAULT 'OPEN' COMMENT 'OPEN, ANSWERED, CLOSED',
    admin_id     BIGINT       NULL,
    admin_reply  TEXT         NULL,
    replied_at   DATETIME     NULL,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_inq_user  FOREIGN KEY (user_id)  REFERENCES users(user_id),
    CONSTRAINT fk_inq_admin FOREIGN KEY (admin_id) REFERENCES users(user_id),
    INDEX idx_inq_status (status, created_at DESC)
) ENGINE=InnoDB;

-- 3) 시스템 공지 / 배너
CREATE TABLE IF NOT EXISTS system_notices (
    notice_id    BIGINT       AUTO_INCREMENT PRIMARY KEY,
    title        VARCHAR(120) NOT NULL,
    message      TEXT         NOT NULL,
    level        VARCHAR(20)  NOT NULL DEFAULT 'INFO' COMMENT 'INFO, WARNING, MAINTENANCE',
    is_active    TINYINT(1)   NOT NULL DEFAULT 1,
    updated_by   BIGINT       NULL,
    updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_notice_admin FOREIGN KEY (updated_by) REFERENCES users(user_id)
) ENGINE=InnoDB;

-- 4) 카지노 2층 구역(Zone) 및 구역 클릭 시 카메라 확대 좌표
CREATE TABLE IF NOT EXISTS casino_zones (
    zone_id         BIGINT        AUTO_INCREMENT PRIMARY KEY,
    zone_code       VARCHAR(30)   NOT NULL UNIQUE,
    zone_name       VARCHAR(60)   NOT NULL,
    floor_level     INT           NOT NULL DEFAULT 1 COMMENT '1: 1층, 2: 2층',
    focus_x         DECIMAL(10,3) NOT NULL DEFAULT 0,
    focus_y         DECIMAL(10,3) NOT NULL DEFAULT 0,
    focus_z         DECIMAL(10,3) NOT NULL DEFAULT 0,
    camera_distance DECIMAL(10,3) NOT NULL DEFAULT 14,
    is_active       TINYINT(1)    NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- 5) 3D GLB 오브젝트 배치 정보
CREATE TABLE IF NOT EXISTS scene_placements (
    placement_id BIGINT        AUTO_INCREMENT PRIMARY KEY,
    zone_id      BIGINT        NOT NULL,
    room_id      BIGINT        NULL,
    object_name  VARCHAR(80)   NOT NULL,
    object_type  VARCHAR(30)   NOT NULL DEFAULT 'TABLE' COMMENT 'TABLE, SLOT_MACHINE, STRUCTURE, DECOR',
    glb_url      VARCHAR(255)  NOT NULL,
    pos_x        DECIMAL(10,3) NOT NULL DEFAULT 0,
    pos_y        DECIMAL(10,3) NOT NULL DEFAULT 0,
    pos_z        DECIMAL(10,3) NOT NULL DEFAULT 0,
    rot_x        DECIMAL(10,3) NOT NULL DEFAULT 0,
    rot_y        DECIMAL(10,3) NOT NULL DEFAULT 0,
    rot_z        DECIMAL(10,3) NOT NULL DEFAULT 0,
    scale_x      DECIMAL(10,3) NOT NULL DEFAULT 1,
    scale_y      DECIMAL(10,3) NOT NULL DEFAULT 1,
    scale_z      DECIMAL(10,3) NOT NULL DEFAULT 1,
    updated_by   BIGINT        NULL,
    updated_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_sp_zone FOREIGN KEY (zone_id) REFERENCES casino_zones(zone_id),
    CONSTRAINT fk_sp_room FOREIGN KEY (room_id) REFERENCES rooms(room_id),
    INDEX idx_sp_zone (zone_id)
) ENGINE=InnoDB;