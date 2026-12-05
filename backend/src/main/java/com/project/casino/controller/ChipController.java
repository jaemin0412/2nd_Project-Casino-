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
import org.springframework.web.bind.annotation.RestController;

import com.project.casino.common.ApiResponse;
import com.project.casino.common.AuthHelper;
import com.project.casino.dto.ChipTransactionDto;
import com.project.casino.dto.UserDto;
import com.project.casino.service.ChipService;

@RestController
@RequestMapping("/api/chips")
public class ChipController {

    @Autowired
    private ChipService chipService;

    @GetMapping("/balance/{userId}")
    public ResponseEntity<ApiResponse<UserDto>> getBalance(
            @PathVariable("userId") Long userId,
            HttpSession session) {
        AuthHelper.requireSelfOrAdmin(session, userId);
        return ResponseEntity.ok(ApiResponse.ok(chipService.getBalance(userId)));
    }

    @GetMapping("/vip-tiers")
    public ResponseEntity<ApiResponse<Object>> getVipTiers() {
        return ResponseEntity.ok(ApiResponse.ok(chipService.getVipTiers()));
    }

    @PostMapping("/charge")
    public ResponseEntity<ApiResponse<ChipTransactionDto>> charge(
            @RequestBody ChipTransactionDto req,
            HttpSession session) {
        Long userId = AuthHelper.resolveSelfOrAdminUserId(session, req.getUserId());
        ChipTransactionDto created = chipService.charge(userId, req.getAmount(), req.getMemo());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "칩 충전이 완료되었습니다."));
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
}