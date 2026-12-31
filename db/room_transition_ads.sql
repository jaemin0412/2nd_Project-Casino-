-- Apply once to the existing casino database before deploying the ad endpoint.
USE casino;

CREATE TABLE IF NOT EXISTS room_transition_ads (
    ad_code VARCHAR(64) PRIMARY KEY,
    file_name VARCHAR(128) NOT NULL,
    duration_ms INT UNSIGNED NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS room_transition_ad_impressions (
    playback_id CHAR(36) PRIMARY KEY,
    ad_code VARCHAR(64) NOT NULL,
    destination_room VARCHAR(64) NOT NULL,
    user_id BIGINT NOT NULL,
    started_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    CONSTRAINT fk_transition_impression_ad FOREIGN KEY (ad_code) REFERENCES room_transition_ads(ad_code),
    INDEX idx_transition_impression_ad_time (ad_code, started_at)
) ENGINE=InnoDB;

INSERT IGNORE INTO room_transition_ads (ad_code, file_name, duration_ms) VALUES
('01_zestora_v2','01_zestora_v2.mp4',6500),
('02_emberbite_v2','02_emberbite_v2.mp4',5500),
('03_rift_run_v2','03_rift_run_v2.mp4',9500),
('04_noctra_v2','04_noctra_v2.mp4',8000),
('05_velmoir_v2','05_velmoir_v2.mp4',9000),
('06_afterpeak_v2','06_afterpeak_v2.mp4',7000),
('07_korune_v2','07_korune_v2.mp4',8500),
('08_mira_form_v2','08_mira_form_v2.mp4',6000),
('09_tideline_v2','09_tideline_v2.mp4',10000),
('10_pulsera_v2','10_pulsera_v2.mp4',7500),
('11_crash_burger','11_crash_burger.mp4',8000),
('12_manduguk','12_manduguk.mp4',8000),
('13_mimi','13_mimi.mp4',8000),
('14_rally_install','14_rally_install.mp4',30020);

-- Lifetime exposure per video. Includes ads with no playback yet.
SELECT a.ad_code, a.file_name, a.duration_ms, COUNT(i.playback_id) AS impressions
FROM room_transition_ads a
LEFT JOIN room_transition_ad_impressions i ON i.ad_code = a.ad_code
GROUP BY a.ad_code, a.file_name, a.duration_ms
ORDER BY impressions DESC, a.ad_code;

-- Daily breakdown by video and destination.
SELECT DATE(started_at) AS exposure_date, ad_code, destination_room, COUNT(*) AS impressions
FROM room_transition_ad_impressions
GROUP BY DATE(started_at), ad_code, destination_room
ORDER BY exposure_date DESC, ad_code, destination_room;
