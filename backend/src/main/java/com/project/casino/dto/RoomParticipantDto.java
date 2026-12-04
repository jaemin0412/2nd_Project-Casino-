package com.project.casino.dto;

import java.sql.Timestamp;

public class RoomParticipantDto {
    private Long participantId;
    private Long roomId;
    private Long userId;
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

    public Integer getSeatNo() { return seatNo; }
    public void setSeatNo(Integer seatNo) { this.seatNo = seatNo; }

    public Integer getIsActive() { return isActive; }
    public void setIsActive(Integer isActive) { this.isActive = isActive; }

    public Timestamp getJoinedAt() { return joinedAt; }
    public void setJoinedAt(Timestamp joinedAt) { this.joinedAt = joinedAt; }

    public Timestamp getLeftAt() { return leftAt; }
    public void setLeftAt(Timestamp leftAt) { this.leftAt = leftAt; }
}