package com.project.casino.dto;

import java.sql.Timestamp;

public class UserGameStatsDto {
    private Long userId;
    private String gameCode;
    private Long totalPlays;
    private Long winCount;
    private Long totalWagered;
    private Long totalPayout;
    private Long maxSingleWin;
    private Timestamp updatedAt;

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getGameCode() { return gameCode; }
    public void setGameCode(String gameCode) { this.gameCode = gameCode; }

    public Long getTotalPlays() { return totalPlays; }
    public void setTotalPlays(Long totalPlays) { this.totalPlays = totalPlays; }

    public Long getWinCount() { return winCount; }
    public void setWinCount(Long winCount) { this.winCount = winCount; }

    public Long getTotalWagered() { return totalWagered; }
    public void setTotalWagered(Long totalWagered) { this.totalWagered = totalWagered; }

    public Long getTotalPayout() { return totalPayout; }
    public void setTotalPayout(Long totalPayout) { this.totalPayout = totalPayout; }

    public Long getMaxSingleWin() { return maxSingleWin; }
    public void setMaxSingleWin(Long maxSingleWin) { this.maxSingleWin = maxSingleWin; }

    public Timestamp getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Timestamp updatedAt) { this.updatedAt = updatedAt; }

    public String getTotalWageredText() { return totalWagered == null ? null : totalWagered.toString(); }
    public String getTotalPayoutText() { return totalPayout == null ? null : totalPayout.toString(); }
    public String getMaxSingleWinText() { return maxSingleWin == null ? null : maxSingleWin.toString(); }
}