package com.project.casino.controller;

import java.util.Map;
import java.util.UUID;
import javax.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.*;
import com.project.casino.common.ApiResponse;
import com.project.casino.common.AuthHelper;
import com.project.casino.mapper.RoomTransitionAdMapper;

@RestController
@RequestMapping("/api/room-transition-ads")
public class RoomTransitionAdController {
    private final RoomTransitionAdMapper mapper;

    public RoomTransitionAdController(RoomTransitionAdMapper mapper) {
        this.mapper = mapper;
    }

    @PostMapping("/impressions")
    public ApiResponse<Object> record(@RequestBody Map<String, String> body, HttpSession session) {
        Long userId = AuthHelper.getLoginUserId(session);
        String playbackId = body.getOrDefault("playbackId", "");
        String adCode = body.getOrDefault("adCode", "");
        String room = body.getOrDefault("roomId", "");
        if (!playbackId.matches("[0-9a-fA-F-]{36}") || !adCode.matches("[a-z0-9_]{1,64}")
                || !room.matches("[a-z0-9-]{1,64}")) {
            throw new IllegalArgumentException("Invalid ad playback");
        }
        mapper.record(UUID.fromString(playbackId).toString(), adCode, room, userId);
        return ApiResponse.ok(null);
    }
}
