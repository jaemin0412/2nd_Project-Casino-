package com.project.casino.dto;

import java.sql.Timestamp;

public class RankingSnapshotDto {
    private Long snapshotId;
    private String periodType;
    private String metricType;
    private String periodKey;
    private Integer rankNo;
    private Long userId;
    private Long scoreValue;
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

    public Long getScoreValue() { return scoreValue; }
    public void setScoreValue(Long scoreValue) { this.scoreValue = scoreValue; }

    public Timestamp getCalculatedAt() { return calculatedAt; }
    public void setCalculatedAt(Timestamp calculatedAt) { this.calculatedAt = calculatedAt; }
}