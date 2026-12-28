package com.project.casino.controller;

import java.util.Map;

import javax.servlet.http.HttpSession;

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
import com.project.casino.common.AuthHelper;
import com.project.casino.service.RankService;

@RestController
@RequestMapping("/api/ranks")
public class RankController {

    @Autowired
    private RankService rankService;

    @GetMapping("/stats/{userId}")
    public ResponseEntity<ApiResponse<Object>> getUserStats(
            @PathVariable("userId") Long userId,
            HttpSession session) {
        AuthHelper.requireSelfOrAdmin(session, userId);
        return ResponseEntity.ok(ApiResponse.ok(rankService.getUserStats(userId)));
    }

    @PostMapping("/stats")
    public ResponseEntity<ApiResponse<Object>> recordGameStat(
            @RequestBody Map<String, Object> req,
            HttpSession session) {
        AuthHelper.requireAdmin(session);
        Long userId = req.get("userId") != null ? ((Number) req.get("userId")).longValue() : null;
        String gameCode = req.get("gameCode") != null ? String.valueOf(req.get("gameCode")) : null;
        Long wagered = req.get("wagered") != null ? ((Number) req.get("wagered")).longValue() : 0L;
        Long payout = req.get("payout") != null ? ((Number) req.get("payout")).longValue() : 0L;
        Boolean isWin = req.get("isWin") != null ? Boolean.valueOf(String.valueOf(req.get("isWin"))) : Boolean.FALSE;

        Object updated = rankService.recordGameStat(userId, gameCode, wagered, payout, isWin);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(updated, "게임 전적이 반영되었습니다."));
    }

    @GetMapping("/live")
    public ResponseEntity<ApiResponse<Object>> getLiveRanking(
            @RequestParam(value = "metricType", required = false) String metricType,
            @RequestParam(value = "limit", required = false) Integer limit) {
        return ResponseEntity.ok(ApiResponse.ok(rankService.getLiveRanking(metricType, limit)));
    }

    @GetMapping("/me/activity")
    public ResponseEntity<ApiResponse<Object>> getMyActivity(HttpSession session) {
        Long userId = AuthHelper.getLoginUserId(session);
        return ResponseEntity.ok(ApiResponse.ok(rankService.getMyGameActivity(userId)));
    }

    @GetMapping("/win-rate")
    public ResponseEntity<ApiResponse<Object>> getWinRateRanking(
            @RequestParam("gameCode") String gameCode,
            @RequestParam(value = "minimumPlays", required = false) Integer minimumPlays,
            @RequestParam(value = "limit", required = false) Integer limit) {
        return ResponseEntity.ok(ApiResponse.ok(rankService.getWinRateRanking(gameCode, minimumPlays, limit)));
    }

    @GetMapping("/snapshots")
    public ResponseEntity<ApiResponse<Object>> getSnapshots(
            @RequestParam(value = "periodType", required = false) String periodType,
            @RequestParam(value = "metricType", required = false) String metricType,
            @RequestParam(value = "periodKey", required = false) String periodKey,
            @RequestParam(value = "limit", required = false) Integer limit) {
        return ResponseEntity.ok(ApiResponse.ok(rankService.getSnapshots(periodType, metricType, periodKey, limit)));
    }

    @PostMapping("/snapshots/refresh")
    public ResponseEntity<ApiResponse<Object>> refreshSnapshots(
            @RequestBody(required = false) Map<String, Object> req,
            HttpSession session) {
        AuthHelper.requireAdmin(session);
        String periodType = (req != null && req.get("periodType") != null) ? String.valueOf(req.get("periodType")) : null;
        String metricType = (req != null && req.get("metricType") != null) ? String.valueOf(req.get("metricType")) : null;
        String periodKey = (req != null && req.get("periodKey") != null) ? String.valueOf(req.get("periodKey")) : null;
        Integer limit = (req != null && req.get("limit") != null) ? ((Number) req.get("limit")).intValue() : null;

        Object saved = rankService.refreshSnapshots(periodType, metricType, periodKey, limit);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(saved, "랭킹 스냅샷이 갱신되었습니다."));
    }
}