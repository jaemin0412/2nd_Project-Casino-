package com.project.casino.dto;

import java.sql.Timestamp;

public class BetDto {
    private Long betId;
    private Long roundId;
    private Long userId;
    private String nickname;
    private Integer vipTierLevel;
    private String badgeColor;
    private String betOption;
    private String betMeta;
    private Long betAmount;
    private Long payoutAmount;
    private Long netProfit;
    private String status;
    private Timestamp createdAt;

    public Long getBetId() { return betId; }
    public void setBetId(Long betId) { this.betId = betId; }

    public Long getRoundId() { return roundId; }
    public void setRoundId(Long roundId) { this.roundId = roundId; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getNickname() { return nickname; }
    public void setNickname(String nickname) { this.nickname = nickname; }

    public Integer getVipTierLevel() { return vipTierLevel; }
    public void setVipTierLevel(Integer vipTierLevel) { this.vipTierLevel = vipTierLevel; }

    public String getBadgeColor() { return badgeColor; }
    public void setBadgeColor(String badgeColor) { this.badgeColor = badgeColor; }

    public String getBetOption() { return betOption; }
    public void setBetOption(String betOption) { this.betOption = betOption; }

    public String getBetMeta() { return betMeta; }
    public void setBetMeta(String betMeta) { this.betMeta = betMeta; }

    public Long getBetAmount() { return betAmount; }
    public void setBetAmount(Long betAmount) { this.betAmount = betAmount; }

    public Long getPayoutAmount() { return payoutAmount; }
    public void setPayoutAmount(Long payoutAmount) { this.payoutAmount = payoutAmount; }

    public Long getNetProfit() { return netProfit; }
    public void setNetProfit(Long netProfit) { this.netProfit = netProfit; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }
}