package com.project.casino.dto;

import java.math.BigDecimal;

public class VipTierDto {
    private Integer tierLevel;
    private String tierCode;
    private String tierName;
    private Long minWagered;
    private Long dailyBonusChips;
    private BigDecimal betLimitMultiplier;
    private String badgeColor;

    public Integer getTierLevel() { return tierLevel; }
    public void setTierLevel(Integer tierLevel) { this.tierLevel = tierLevel; }

    public String getTierCode() { return tierCode; }
    public void setTierCode(String tierCode) { this.tierCode = tierCode; }

    public String getTierName() { return tierName; }
    public void setTierName(String tierName) { this.tierName = tierName; }

    public Long getMinWagered() { return minWagered; }
    public void setMinWagered(Long minWagered) { this.minWagered = minWagered; }

    public Long getDailyBonusChips() { return dailyBonusChips; }
    public void setDailyBonusChips(Long dailyBonusChips) { this.dailyBonusChips = dailyBonusChips; }

    public BigDecimal getBetLimitMultiplier() { return betLimitMultiplier; }
    public void setBetLimitMultiplier(BigDecimal betLimitMultiplier) { this.betLimitMultiplier = betLimitMultiplier; }

    public String getBadgeColor() { return badgeColor; }
    public void setBadgeColor(String badgeColor) { this.badgeColor = badgeColor; }
}