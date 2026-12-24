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
import com.project.casino.dto.ChipTransactionDto;
import com.project.casino.dto.UserDto;
import com.project.casino.service.ChipService;
import com.project.casino.service.PokerSettlementService;

@RestController
@RequestMapping("/api/chips")
public class ChipController {

    @Autowired
    private ChipService chipService;

    @Autowired
    private PokerSettlementService pokerSettlementService;

    @GetMapping("/balance/{userId}")
    public ResponseEntity<ApiResponse<UserDto>> getBalance(
            @PathVariable("userId") Long userId,
            HttpSession session) {
        AuthHelper.requireSelfOrAdmin(session, userId);
        return ResponseEntity.ok(ApiResponse.ok(chipService.getBalance(userId)));
    }

    @GetMapping("/policy")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getPolicy(
            @RequestParam(value = "userId", required = false) Long reqUserId,
            HttpSession session) {
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, reqUserId);
        return ResponseEntity.ok(ApiResponse.ok(chipService.getExchangePolicy(userId)));
    }

    @GetMapping("/vip-tiers")
    public ResponseEntity<ApiResponse<Object>> getVipTiers() {
        return ResponseEntity.ok(ApiResponse.ok(chipService.getVipTiers()));
    }

    @PostMapping("/charge")
    public ResponseEntity<ApiResponse<ChipTransactionDto>> charge(
            @RequestBody(required = false) ChipTransactionDto req,
            HttpSession session) {
        Long reqUserId = (req != null) ? req.getUserId() : null;
        Long amount = (req != null) ? req.getAmount() : null;
        String memo = (req != null) ? req.getMemo() : null;
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, reqUserId);
        ChipTransactionDto created = chipService.charge(userId, amount, memo);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "파산 구제 칩이 지급되었습니다."));
    }

    @PostMapping("/vending")
    public ResponseEntity<ApiResponse<ChipTransactionDto>> buyVendingDrink(HttpSession session) {
        Long userId = AuthHelper.getLoginUserId(session);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(chipService.buyVendingDrink(userId)));
    }

    @PostMapping("/withdraw")
    public ResponseEntity<ApiResponse<ChipTransactionDto>> withdraw(
            @RequestBody ChipTransactionDto req,
            HttpSession session) {
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, req.getUserId());
        ChipTransactionDto created = chipService.withdraw(userId, req.getAmount(), req.getMemo());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "칩 환전이 완료되었습니다."));
    }

    @PostMapping("/daily-bonus")
    public ResponseEntity<ApiResponse<ChipTransactionDto>> claimDailyBonus(
            @RequestBody(required = false) Map<String, Object> req,
            HttpSession session) {
        Long reqUserId = (req != null && req.get("userId") != null)
                ? ((Number) req.get("userId")).longValue() : null;
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, reqUserId);
        ChipTransactionDto bonusTx = chipService.claimDailyBonus(userId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(bonusTx, "일일 VIP 보너스가 지급되었습니다."));
    }

    @GetMapping("/transactions/{userId}")
    public ResponseEntity<ApiResponse<Object>> getTransactions(
            @PathVariable("userId") Long userId,
            HttpSession session) {
        AuthHelper.requireSelfOrAdmin(session, userId);
        return ResponseEntity.ok(ApiResponse.ok(chipService.getTransactions(userId)));
    }
    
    @GetMapping("/missions")
    public ResponseEntity<ApiResponse<Object>> getMissions(
            @RequestParam(value = "userId", required = false) Long reqUserId,
            HttpSession session) {
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, reqUserId);
        return ResponseEntity.ok(ApiResponse.ok(chipService.getDailyMissions(userId)));
    }

    @PostMapping("/missions/{missionCode}/claim")
    public ResponseEntity<ApiResponse<ChipTransactionDto>> claimMission(
            @PathVariable("missionCode") String missionCode,
            @RequestBody(required = false) Map<String, Object> req,
            HttpSession session) {
        Long reqUserId = (req != null && req.get("userId") != null)
                ? ((Number) req.get("userId")).longValue() : null;
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, reqUserId);
        ChipTransactionDto tx = chipService.claimMissionReward(userId, missionCode);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(tx, "일일 미션 보상이 지급되었습니다."));
    }
    
    @PostMapping("/settle")
    public ResponseEntity<ApiResponse<UserDto>> settleGame(
            @RequestBody Map<String, Object> req,
            HttpSession session) {
        Long reqUserId = (req != null && req.get("userId") != null)
                ? ((Number) req.get("userId")).longValue() : null;
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, reqUserId);
        long delta = (req != null && req.get("delta") != null)
                ? ((Number) req.get("delta")).longValue() : 0L;
        String memo = (req != null && req.get("memo") != null)
                ? String.valueOf(req.get("memo")) : "CARD GAME SETTLE";

        String receipt = req != null && req.get("receipt") instanceof String ? (String) req.get("receipt") : "";
        UserDto updated = receipt.isEmpty()
                ? chipService.settleCardGame(userId, delta, memo)
                : pokerSettlementService.settle(userId, receipt, memo);
        return ResponseEntity.ok(ApiResponse.ok(updated, "게임 칩이 정산되었습니다."));
    }
}