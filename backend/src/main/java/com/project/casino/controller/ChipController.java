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
import org.springframework.web.bind.annotation.RestController;

import com.project.casino.common.ApiResponse;
import com.project.casino.dto.ChipTransactionDto;
import com.project.casino.dto.UserDto;
import com.project.casino.dto.VipTierDto;
import com.project.casino.service.ChipService;

@RestController
@RequestMapping("/api/chips")
public class ChipController {

    @Autowired
    private ChipService chipService;

    @GetMapping("/balance/{userId}")
    public ResponseEntity<ApiResponse<UserDto>> getBalance(@PathVariable("userId") Long userId) {
        return ResponseEntity.ok(ApiResponse.ok(chipService.getBalance(userId)));
    }

    @GetMapping("/vip-tiers")
    public ResponseEntity<ApiResponse<List<VipTierDto>>> getVipTiers() {
        return ResponseEntity.ok(ApiResponse.ok(chipService.getVipTiers()));
    }

    @PostMapping("/charge")
    public ResponseEntity<ApiResponse<ChipTransactionDto>> charge(@RequestBody ChipTransactionDto req) {
        ChipTransactionDto created = chipService.charge(req.getUserId(), req.getAmount(), req.getMemo());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "칩 충전이 완료되었습니다."));
    }

    @PostMapping("/withdraw")
    public ResponseEntity<ApiResponse<ChipTransactionDto>> withdraw(@RequestBody ChipTransactionDto req) {
        ChipTransactionDto created = chipService.withdraw(req.getUserId(), req.getAmount(), req.getMemo());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "칩 환전이 완료되었습니다."));
    }

    @PostMapping("/daily-bonus")
    public ResponseEntity<ApiResponse<ChipTransactionDto>> claimDailyBonus(@RequestBody Map<String, Object> req) {
        Long userId = req.get("userId") != null ? ((Number) req.get("userId")).longValue() : null;
        ChipTransactionDto bonusTx = chipService.claimDailyBonus(userId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(bonusTx, "일일 VIP 보너스가 지급되었습니다."));
    }

    @GetMapping("/transactions/{userId}")
    public ResponseEntity<ApiResponse<List<ChipTransactionDto>>> getTransactions(
            @PathVariable("userId") Long userId) {
        return ResponseEntity.ok(ApiResponse.ok(chipService.getTransactions(userId)));
    }
}