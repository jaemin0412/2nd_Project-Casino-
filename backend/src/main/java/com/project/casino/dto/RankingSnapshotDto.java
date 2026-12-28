package com.project.casino.dto;

import java.sql.Timestamp;

public class RankingSnapshotDto {
    private Long snapshotId;
    private String periodType;
    private String metricType;
    private String periodKey;
    private Integer rankNo;
    private Long userId;
    private String nickname;
    private Integer vipTierLevel;
    private String vipTierCode;
    private String badgeColor;
    private Long scoreValue;
    private Double winRate;
    private Timestamp calculatedAt;

    public Long getSnapshotId() { return snapshotId; }
    public void setSnapshotId(Long snapshotId) { this.snapshotId = snapshotId; }

    public String getPeriodType() { return periodType; }
    public void setPeriodType(String periodType) { this.periodType = periodType; }

    public String getMetricType() { return metricType; }
    public void setMetricType(String metricType) { this.metricType = metricType; }

    public String getPeriodKey() { return periodKey; }
    public void setPeriodKey(String periodKey) { this.periodKey = periodKey; }

    public Integer getRankNo() { return rankNo; }
    public void setRankNo(Integer rankNo) { this.rankNo = rankNo; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getNickname() { return nickname; }
    public void setNickname(String nickname) { this.nickname = nickname; }

    public Integer getVipTierLevel() { return vipTierLevel; }
    public void setVipTierLevel(Integer vipTierLevel) { this.vipTierLevel = vipTierLevel; }

    public String getVipTierCode() { return vipTierCode; }
    public void setVipTierCode(String vipTierCode) { this.vipTierCode = vipTierCode; }

    public String getBadgeColor() { return badgeColor; }
    public void setBadgeColor(String badgeColor) { this.badgeColor = badgeColor; }

    public Long getScoreValue() { return scoreValue; }
    public void setScoreValue(Long scoreValue) { this.scoreValue = scoreValue; }
    public Double getWinRate() { return winRate; }
    public void setWinRate(Double winRate) { this.winRate = winRate; }

    public Timestamp getCalculatedAt() { return calculatedAt; }
    public void setCalculatedAt(Timestamp calculatedAt) { this.calculatedAt = calculatedAt; }

    public String getScoreValueText() { return scoreValue == null ? null : scoreValue.toString(); }
}
