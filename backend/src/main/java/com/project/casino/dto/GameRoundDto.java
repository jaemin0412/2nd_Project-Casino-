package com.project.casino.dto;

import java.sql.Timestamp;

public class GameRoundDto {
    private Long roundId;
    private Long roomId;
    private String gameCode;
    private Integer roundNo;
    private String status;
    private String resultData;
    private Timestamp startedAt;
    private Timestamp settledAt;

    public Long getRoundId() { return roundId; }
    public void setRoundId(Long roundId) { this.roundId = roundId; }

    public Long getRoomId() { return roomId; }
    public void setRoomId(Long roomId) { this.roomId = roomId; }

    public String getGameCode() { return gameCode; }
    public void setGameCode(String gameCode) { this.gameCode = gameCode; }

    public Integer getRoundNo() { return roundNo; }
    public void setRoundNo(Integer roundNo) { this.roundNo = roundNo; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getResultData() { return resultData; }
    public void setResultData(String resultData) { this.resultData = resultData; }

    public Timestamp getStartedAt() { return startedAt; }
    public void setStartedAt(Timestamp startedAt) { this.startedAt = startedAt; }

    public Timestamp getSettledAt() { return settledAt; }
    public void setSettledAt(Timestamp settledAt) { this.settledAt = settledAt; }
}