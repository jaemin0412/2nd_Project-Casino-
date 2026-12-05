package com.project.casino.dto;

import java.sql.Timestamp;

public class RoomDto {
    private Long roomId;
    private String gameCode;
    private String gameName;
    private Long hostUserId;
    private String hostNickname;
    private String roomName;
    private String inviteCode;
    private Integer isPrivate;
    private Integer requiredVipLevel;
    private Long minBet;
    private Long maxBet;
    private Integer maxPlayers;
    private Integer currentPlayers;
    private String status;
    private Timestamp createdAt;
    private Timestamp closedAt;

    public Long getRoomId() { return roomId; }
    public void setRoomId(Long roomId) { this.roomId = roomId; }

    public String getGameCode() { return gameCode; }
    public void setGameCode(String gameCode) { this.gameCode = gameCode; }

    public String getGameName() { return gameName; }
    public void setGameName(String gameName) { this.gameName = gameName; }

    public Long getHostUserId() { return hostUserId; }
    public void setHostUserId(Long hostUserId) { this.hostUserId = hostUserId; }

    public String getHostNickname() { return hostNickname; }
    public void setHostNickname(String hostNickname) { this.hostNickname = hostNickname; }

    public String getRoomName() { return roomName; }
    public void setRoomName(String roomName) { this.roomName = roomName; }

    public String getInviteCode() { return inviteCode; }
    public void setInviteCode(String inviteCode) { this.inviteCode = inviteCode; }

    public Integer getIsPrivate() { return isPrivate; }
    public void setIsPrivate(Integer isPrivate) { this.isPrivate = isPrivate; }

    public Integer getRequiredVipLevel() { return requiredVipLevel; }
    public void setRequiredVipLevel(Integer requiredVipLevel) { this.requiredVipLevel = requiredVipLevel; }

    public Long getMinBet() { return minBet; }
    public void setMinBet(Long minBet) { this.minBet = minBet; }

    public Long getMaxBet() { return maxBet; }
    public void setMaxBet(Long maxBet) { this.maxBet = maxBet; }

    public Integer getMaxPlayers() { return maxPlayers; }
    public void setMaxPlayers(Integer maxPlayers) { this.maxPlayers = maxPlayers; }

    public Integer getCurrentPlayers() { return currentPlayers; }
    public void setCurrentPlayers(Integer currentPlayers) { this.currentPlayers = currentPlayers; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    public Timestamp getClosedAt() { return closedAt; }
    public void setClosedAt(Timestamp closedAt) { this.closedAt = closedAt; }
}