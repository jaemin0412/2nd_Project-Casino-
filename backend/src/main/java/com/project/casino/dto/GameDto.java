package com.project.casino.dto;

public class GameDto {
    private String gameCode;
    private String gameName;
    private Long defaultMinBet;
    private Long defaultMaxBet;
    private Integer maxSeats;
    private String rulesConfig;
    private Integer isActive;

    public String getGameCode() { return gameCode; }
    public void setGameCode(String gameCode) { this.gameCode = gameCode; }

    public String getGameName() { return gameName; }
    public void setGameName(String gameName) { this.gameName = gameName; }

    public Long getDefaultMinBet() { return defaultMinBet; }
    public void setDefaultMinBet(Long defaultMinBet) { this.defaultMinBet = defaultMinBet; }

    public Long getDefaultMaxBet() { return defaultMaxBet; }
    public void setDefaultMaxBet(Long defaultMaxBet) { this.defaultMaxBet = defaultMaxBet; }

    public Integer getMaxSeats() { return maxSeats; }
    public void setMaxSeats(Integer maxSeats) { this.maxSeats = maxSeats; }

    public String getRulesConfig() { return rulesConfig; }
    public void setRulesConfig(String rulesConfig) { this.rulesConfig = rulesConfig; }

    public Integer getIsActive() { return isActive; }
    public void setIsActive(Integer isActive) { this.isActive = isActive; }
}