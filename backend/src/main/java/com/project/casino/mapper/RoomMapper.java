package com.project.casino.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Param;

import com.project.casino.dto.RoomDto;
import com.project.casino.dto.RoomParticipantDto;

public interface RoomMapper {
    List<RoomDto> findRooms(@Param("gameCode") String gameCode, @Param("status") String status);

    RoomDto findRoomById(@Param("roomId") Long roomId);

    int insertRoom(RoomDto room);

    int updateRoomStatus(@Param("roomId") Long roomId, @Param("status") String status);

    int closeRoom(@Param("roomId") Long roomId);

    int countActiveParticipants(@Param("roomId") Long roomId);

    RoomParticipantDto findActiveParticipant(@Param("roomId") Long roomId, @Param("userId") Long userId);

    List<RoomParticipantDto> findParticipantsByRoomId(@Param("roomId") Long roomId);

    int insertParticipant(RoomParticipantDto participant);

    int updateActiveSeat(@Param("roomId") Long roomId, @Param("userId") Long userId, @Param("seatNo") Integer seatNo);

    int leaveParticipant(@Param("roomId") Long roomId, @Param("userId") Long userId);
}