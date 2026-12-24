package com.project.casino.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.casino.dto.GameDto;
import com.project.casino.dto.RoomDto;
import com.project.casino.dto.RoomParticipantDto;
import com.project.casino.dto.UserDto;
import com.project.casino.mapper.GameMapper;
import com.project.casino.mapper.RoomMapper;
import com.project.casino.mapper.UserMapper;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

import com.project.casino.dto.BetDto;
import com.project.casino.dto.GameRoundDto;

@Service
public class RoomService {

    @Autowired
    private RoomMapper roomMapper;

    @Autowired
    private GameMapper gameMapper;

    @Autowired
    private UserMapper userMapper;

    public List<RoomDto> getRooms(String gameCode, String status) {
        String normalizedCode = (gameCode != null && !gameCode.trim().isEmpty())
                ? gameCode.trim().toUpperCase() : null;
        String normalizedStatus = (status != null && !status.trim().isEmpty())
                ? status.trim().toUpperCase() : null;
        return roomMapper.findRooms(normalizedCode, normalizedStatus);
    }

    public RoomDto getRoom(Long roomId) {
        RoomDto room = roomMapper.findRoomById(roomId);
        if (room == null) {
            throw new IllegalArgumentException("존재하지 않는 방입니다.");
        }
        return room;
    }

    public List<RoomParticipantDto> getParticipants(Long roomId) {
        getRoom(roomId);
        return roomMapper.findParticipantsByRoomId(roomId);
    }
    
    public Map<String, Object> getRoomState(Long roomId, Long loginUserId, Integer recentLimit) {
        RoomDto room = getRoom(roomId);
        int safeLimit = (recentLimit == null || recentLimit <= 0) ? 10 : Math.min(recentLimit, 50);

        GameDto game = gameMapper.findGameByCode(room.getGameCode());
        List<RoomParticipantDto> participants = roomMapper.findParticipantsByRoomId(roomId);
        GameRoundDto currentRound = gameMapper.findLatestRoundByRoomId(roomId);
        List<BetDto> currentBets = (currentRound != null)
                ? gameMapper.findBetsByRoundId(currentRound.getRoundId())
                : Collections.emptyList();
        List<GameRoundDto> recentRounds = gameMapper.findRecentSettledRoundsByRoomId(roomId, safeLimit);

        UserDto me = (loginUserId != null) ? userMapper.findById(loginUserId) : null;
        RoomParticipantDto mySeat = (loginUserId != null)
                ? roomMapper.findActiveParticipant(roomId, loginUserId) : null;
        boolean isHost = (loginUserId != null && room.getHostUserId() != null
                && room.getHostUserId().equals(loginUserId));

        Map<String, Object> state = new LinkedHashMap<>();
        state.put("serverTime", System.currentTimeMillis());
        state.put("room", room);
        state.put("game", game);
        state.put("participants", participants);
        state.put("currentRound", currentRound);
        state.put("currentBets", currentBets);
        state.put("recentRounds", recentRounds);
        state.put("mySeat", mySeat);
        state.put("isHost", isHost);
        state.put("me", me);
        return state;
    }

    @Transactional
    public RoomDto createRoom(RoomDto req) {
        if (req == null || req.getGameCode() == null || req.getGameCode().trim().isEmpty()) {
            throw new IllegalArgumentException("게임 코드는 필수입니다.");
        }
        if (req.getHostUserId() == null) {
            throw new IllegalArgumentException("방장 회원 ID는 필수입니다.");
        }

        UserDto host = userMapper.findById(req.getHostUserId());
        if (host == null) {
            throw new IllegalArgumentException("존재하지 않는 방장 회원입니다.");
        }

        String normalizedCode = req.getGameCode().trim().toUpperCase();
        GameDto game = gameMapper.findGameByCode(normalizedCode);
        if (game == null || game.getIsActive() == null || game.getIsActive() != 1) {
            throw new IllegalArgumentException("이용할 수 없는 게임입니다.");
        }

        int isPrivate = (req.getIsPrivate() != null && req.getIsPrivate() == 1) ? 1 : 0;
        if (isPrivate == 1 && (req.getInviteCode() == null || req.getInviteCode().trim().isEmpty())) {
            throw new IllegalArgumentException("비공개 방은 초대 코드가 필요합니다.");
        }

        RoomDto room = new RoomDto();
        room.setGameCode(normalizedCode);
        room.setHostUserId(req.getHostUserId());
        room.setRoomName((req.getRoomName() == null || req.getRoomName().trim().isEmpty())
                ? (game.getGameName() + " 테이블") : req.getRoomName().trim());
        room.setInviteCode(isPrivate == 1 ? req.getInviteCode().trim() : null);
        room.setIsPrivate(isPrivate);
        room.setRequiredVipLevel(req.getRequiredVipLevel() != null ? req.getRequiredVipLevel() : 1);
        room.setMinBet(req.getMinBet() != null ? req.getMinBet() : game.getDefaultMinBet());
        room.setMaxBet(req.getMaxBet() != null ? req.getMaxBet() : game.getDefaultMaxBet());
        room.setMaxPlayers(req.getMaxPlayers() != null ? req.getMaxPlayers() :
                (game.getMaxSeats() != null ? game.getMaxSeats() : 6));
        room.setStatus("OPEN");

        roomMapper.insertRoom(room);

        RoomParticipantDto hostParticipant = new RoomParticipantDto();
        hostParticipant.setRoomId(room.getRoomId());
        hostParticipant.setUserId(req.getHostUserId());
        hostParticipant.setSeatNo(1);
        hostParticipant.setIsActive(1);
        roomMapper.insertParticipant(hostParticipant);

        return roomMapper.findRoomById(room.getRoomId());
    }

    @Transactional
    public RoomParticipantDto joinRoom(Long roomId, Long userId, Integer seatNo, String inviteCode) {
        if (roomId == null || userId == null) {
            throw new IllegalArgumentException("방 ID와 회원 ID는 필수입니다.");
        }

        RoomDto room = getRoom(roomId);
        if ("CLOSED".equalsIgnoreCase(room.getStatus())) {
            throw new IllegalArgumentException("종료된 방에는 입장할 수 없습니다.");
        }

        UserDto user = userMapper.findById(userId);
        if (user == null) {
            throw new IllegalArgumentException("존재하지 않는 회원입니다.");
        }

        if (room.getRequiredVipLevel() != null && user.getVipTierLevel() != null
                && user.getVipTierLevel() < room.getRequiredVipLevel()) {
            throw new IllegalArgumentException("입장에 필요한 VIP 등급(" + room.getRequiredVipLevel() + ")이 부족합니다.");
        }

        if (room.getIsPrivate() != null && room.getIsPrivate() == 1) {
            if (room.getInviteCode() != null && !room.getInviteCode().equals(inviteCode)) {
                throw new IllegalArgumentException("초대 코드가 일치하지 않습니다.");
            }
        }

        RoomParticipantDto existing = roomMapper.findActiveParticipant(roomId, userId);
        if (existing != null) {
            throw new IllegalArgumentException("이미 해당 방에 입장해 있습니다.");
        }

        int currentCount = roomMapper.countActiveParticipants(roomId);
        if (room.getMaxPlayers() != null && currentCount >= room.getMaxPlayers()) {
            throw new IllegalArgumentException("방 정원이 가득 찼습니다.");
        }

        RoomParticipantDto participant = new RoomParticipantDto();
        participant.setRoomId(roomId);
        participant.setUserId(userId);
        participant.setSeatNo(seatNo != null ? seatNo : (currentCount + 1));
        participant.setIsActive(1);

        roomMapper.insertParticipant(participant);
        return roomMapper.findActiveParticipant(roomId, userId);
    }

    @Transactional
    public void leaveRoom(Long roomId, Long userId) {
        if (roomId == null || userId == null) {
            throw new IllegalArgumentException("방 ID와 회원 ID는 필수입니다.");
        }
        getRoom(roomId);

        int updated = roomMapper.leaveParticipant(roomId, userId);
        if (updated == 0) {
            throw new IllegalArgumentException("현재 방에 참여 중인 회원이 아닙니다.");
        }
    }

    @Transactional
    public RoomDto closeRoom(Long roomId, Long loginUserId, boolean isAdmin) {
        RoomDto room = getRoom(roomId);
        if (!isAdmin) {
            if (room.getHostUserId() == null || !room.getHostUserId().equals(loginUserId)) {
                throw new SecurityException("방장만 방을 종료할 수 있습니다.");
            }
        }
        roomMapper.closeRoom(roomId);
        return roomMapper.findRoomById(roomId);
    }
}