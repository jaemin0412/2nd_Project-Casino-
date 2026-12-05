package com.project.casino.dto;

import java.sql.Timestamp;

public class RoomParticipantDto {
    private Long participantId;
    private Long roomId;
    private Long userId;
    private String nickname;
    private Integer vipTierLevel;
    private String vipTierCode;
    private String badgeColor;
    private Long chipBalance;
    private Integer seatNo;
    private Integer isActive;
    private Timestamp joinedAt;
    private Timestamp leftAt;

    public Long getParticipantId() { return participantId; }
    public void setParticipantId(Long participantId) { this.participantId = participantId; }

    public Long getRoomId() { return roomId; }
    public void setRoomId(Long roomId) { this.roomId = roomId; }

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

    public Long getChipBalance() { return chipBalance; }
    public void setChipBalance(Long chipBalance) { this.chipBalance = chipBalance; }

    public Integer getSeatNo() { return seatNo; }
    public void setSeatNo(Integer seatNo) { this.seatNo = seatNo; }

    public Integer getIsActive() { return isActive; }
    public void setIsActive(Integer isActive) { this.isActive = isActive; }

    public Timestamp getJoinedAt() { return joinedAt; }
    public void setJoinedAt(Timestamp joinedAt) { this.joinedAt = joinedAt; }

    public Timestamp getLeftAt() { return leftAt; }
    public void setLeftAt(Timestamp leftAt) { this.leftAt = leftAt; }
}