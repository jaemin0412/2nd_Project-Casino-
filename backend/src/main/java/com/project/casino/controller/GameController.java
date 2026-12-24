package com.project.casino.controller;

import java.util.Map;
import java.util.List;
import java.util.ArrayList;

import javax.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.project.casino.common.ApiResponse;
import com.project.casino.common.AuthHelper;
import com.project.casino.dto.BetDto;
import com.project.casino.dto.GameRoundDto;
import com.project.casino.service.GameService;

@RestController
@RequestMapping("/api/games")
public class GameController {

    @Autowired
    private GameService gameService;
    @Autowired private com.project.casino.service.RoomService baccaratRoomLookup;
    private void requireLegacyGame(String code) {
        if("BACCARAT".equalsIgnoreCase(code)||"BLACKJACK".equalsIgnoreCase(code)||"POKER".equalsIgnoreCase(code))throw new IllegalArgumentException("Use the dedicated shared-table API");
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Object>> getActiveGames() {
        return ResponseEntity.ok(ApiResponse.ok(gameService.getActiveGames()));
    }

    @PostMapping("/rounds/start")
    public ResponseEntity<ApiResponse<GameRoundDto>> startRound(@RequestBody GameRoundDto req) {
        requireLegacyGame(baccaratRoomLookup.getRoom(req.getRoomId()).getGameCode());
        GameRoundDto created = gameService.startRound(req.getGameCode(), req.getRoomId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "게임 라운드가 시작되었습니다."));
    }

    @GetMapping("/rounds/{roundId}")
    public ResponseEntity<ApiResponse<GameRoundDto>> getRound(@PathVariable("roundId") Long roundId) {
        return ResponseEntity.ok(ApiResponse.ok(gameService.getRound(roundId)));
    }

    @PostMapping("/rounds/{roundId}/resolve")
    public ResponseEntity<ApiResponse<Object>> resolveRound(@PathVariable("roundId") Long roundId) {
        requireLegacyGame(gameService.getRound(roundId).getGameCode());
        Object resolved = gameService.resolveRound(roundId);
        return ResponseEntity.ok(ApiResponse.ok(resolved, "라운드 추첨 및 정산이 완료되었습니다."));
    }

    @PostMapping("/bets")
    public ResponseEntity<ApiResponse<BetDto>> placeBet(@RequestBody BetDto req, HttpSession session) {
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, req.getUserId());
        requireLegacyGame(gameService.getRound(req.getRoundId()).getGameCode());
        req.setUserId(userId);
        BetDto created = gameService.placeBet(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "베팅이 완료되었습니다."));
    }

    @GetMapping("/bets/user/{userId}")
    public ResponseEntity<ApiResponse<Object>> getUserBets(
            @PathVariable("userId") Long userId,
            HttpSession session) {
        AuthHelper.requireSelfOrAdmin(session, userId);
        return ResponseEntity.ok(ApiResponse.ok(gameService.getUserBets(userId)));
    }

    @PostMapping("/settle")
    public ResponseEntity<ApiResponse<BetDto>> settleBet(
            @RequestBody Map<String, Object> req,
            HttpSession session) {
        AuthHelper.requireAdmin(session);
        Long betId = req.get("betId") != null ? ((Number) req.get("betId")).longValue() : null;
        Long payoutAmount = req.get("payoutAmount") != null ? ((Number) req.get("payoutAmount")).longValue() : 0L;
        String status = req.get("status") != null ? String.valueOf(req.get("status")) : null;
        String resultData = req.get("resultData") != null ? String.valueOf(req.get("resultData")) : null;

        BetDto settled = gameService.settleBet(betId, payoutAmount, status, resultData);
        return ResponseEntity.ok(ApiResponse.ok(settled, "베팅 정산이 완료되었습니다."));
    }

    @PostMapping("/play")
    public ResponseEntity<ApiResponse<Object>> playInstant(
            @RequestBody Map<String, Object> req,
            HttpSession session) {
        Long roomId = req.get("roomId") != null ? ((Number) req.get("roomId")).longValue() : null;
        String gameCode = req.get("gameCode") != null ? String.valueOf(req.get("gameCode")) : null;
        Long reqUserId = req.get("userId") != null ? ((Number) req.get("userId")).longValue() : null;
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, reqUserId);
        String betOption = req.get("betOption") != null ? String.valueOf(req.get("betOption")) : null;
        Long betAmount = req.get("betAmount") != null ? ((Number) req.get("betAmount")).longValue() : null;
        String betMeta = req.get("betMeta") != null ? String.valueOf(req.get("betMeta")) : null;

        requireLegacyGame(gameCode);
        if(roomId!=null)requireLegacyGame(baccaratRoomLookup.getRoom(roomId).getGameCode());
        String slotMachineId = req.get("slotMachineId") instanceof String
                ? (String) req.get("slotMachineId") : null;
        Object played;
        if ("ROULETTE".equalsIgnoreCase(gameCode) && req.containsKey("bets")) {
            Object draft = req.get("bets");
            if (!(draft instanceof List) || ((List<?>) draft).size() > 46) {
                throw new IllegalArgumentException("룰렛 베팅을 확인해주세요.");
            }
            List<BetDto> bets = new ArrayList<>();
            for (Object entry : (List<?>) draft) {
                if (!(entry instanceof Map)) throw new IllegalArgumentException("룰렛 베팅을 확인해주세요.");
                Map<?, ?> fields = (Map<?, ?>) entry;
                Object amount = fields.get("betAmount");
                Object option = fields.get("betOption");
                if (!(option instanceof String) || !(amount instanceof Integer || amount instanceof Long)) {
                    throw new IllegalArgumentException("룰렛 베팅 금액을 확인해주세요.");
                }
                BetDto bet = new BetDto();
                bet.setBetOption((String) option);
                bet.setBetAmount(((Number) amount).longValue());
                bets.add(bet);
            }
            played = gameService.playRouletteDraft(roomId, userId, bets);
        } else {
            played = gameService.playInstant(roomId, gameCode, userId, betOption, betAmount, betMeta, slotMachineId);
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(played, "게임 플레이 및 정산이 완료되었습니다."));
    }
}