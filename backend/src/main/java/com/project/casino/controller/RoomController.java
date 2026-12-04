package com.project.casino.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.casino.common.ApiResponse;
import com.project.casino.dto.RoomDto;
import com.project.casino.dto.RoomParticipantDto;
import com.project.casino.service.RoomService;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {

    @Autowired
    private RoomService roomService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<RoomDto>>> getRooms(
            @RequestParam(value = "gameCode", required = false) String gameCode,
            @RequestParam(value = "status", required = false) String status) {
        return ResponseEntity.ok(ApiResponse.ok(roomService.getRooms(gameCode, status)));
    }

    @GetMapping("/{roomId}")
    public ResponseEntity<ApiResponse<RoomDto>> getRoom(@PathVariable("roomId") Long roomId) {
        return ResponseEntity.ok(ApiResponse.ok(roomService.getRoom(roomId)));
    }

    @GetMapping("/{roomId}/participants")
    public ResponseEntity<ApiResponse<List<RoomParticipantDto>>> getParticipants(
            @PathVariable("roomId") Long roomId) {
        return ResponseEntity.ok(ApiResponse.ok(roomService.getParticipants(roomId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<RoomDto>> createRoom(@RequestBody RoomDto req) {
        RoomDto created = roomService.createRoom(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "방이 생성되었습니다."));
    }

    @PostMapping("/{roomId}/join")
    public ResponseEntity<ApiResponse<RoomParticipantDto>> joinRoom(
            @PathVariable("roomId") Long roomId,
            @RequestBody Map<String, Object> req) {
        Long userId = req.get("userId") != null ? ((Number) req.get("userId")).longValue() : null;
        Integer seatNo = req.get("seatNo") != null ? ((Number) req.get("seatNo")).intValue() : null;
        String inviteCode = req.get("inviteCode") != null ? String.valueOf(req.get("inviteCode")) : null;

        RoomParticipantDto joined = roomService.joinRoom(roomId, userId, seatNo, inviteCode);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(joined, "방에 입장했습니다."));
    }

    @PostMapping("/{roomId}/leave")
    public ResponseEntity<ApiResponse<Void>> leaveRoom(
            @PathVariable("roomId") Long roomId,
            @RequestBody Map<String, Object> req) {
        Long userId = req.get("userId") != null ? ((Number) req.get("userId")).longValue() : null;
        roomService.leaveRoom(roomId, userId);
        return ResponseEntity.ok(ApiResponse.ok(null, "방에서 퇴장했습니다."));
    }

    @PostMapping("/{roomId}/close")
    public ResponseEntity<ApiResponse<RoomDto>> closeRoom(@PathVariable("roomId") Long roomId) {
        return ResponseEntity.ok(ApiResponse.ok(roomService.closeRoom(roomId), "방이 종료되었습니다."));
    }
}