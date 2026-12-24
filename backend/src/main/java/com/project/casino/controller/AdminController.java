package com.project.casino.controller;

import java.util.List;
import java.util.Map;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.casino.common.ApiResponse;
import com.project.casino.common.AuthHelper;
import com.project.casino.service.AdminService;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private AdminService adminService;

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List>> getUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            HttpSession session) {
        AuthHelper.requireAdmin(session);
        return ResponseEntity.ok(ApiResponse.ok(adminService.getUsers(keyword, status)));
    }

    @PatchMapping("/users/{userId}/status")
    public ResponseEntity<ApiResponse<Void>> updateUserStatus(
            @PathVariable Long userId,
            @RequestBody Map body,
            HttpSession session,
            HttpServletRequest request) {
        Long adminId = AuthHelper.getLoginUserId(session);
        AuthHelper.requireAdmin(session);
        String status = String.valueOf(body.get("status"));
        adminService.updateUserStatus(adminId, userId, status, request.getRemoteAddr());
        return ResponseEntity.ok(ApiResponse.ok(null, "회원 상태가 변경되었습니다."));
    }

    @PostMapping("/users/{userId}/chips")
    public ResponseEntity<ApiResponse<Void>> adjustUserChips(
            @PathVariable Long userId,
            @RequestBody Map body,
            HttpSession session,
            HttpServletRequest request) {
        Long adminId = AuthHelper.getLoginUserId(session);
        AuthHelper.requireAdmin(session);
        long amount = Long.parseLong(String.valueOf(body.get("amount")));
        String memo = body.get("memo") != null ? String.valueOf(body.get("memo")) : "관리자 칩 조정";
        adminService.adjustUserChips(adminId, userId, amount, memo, request.getRemoteAddr());
        return ResponseEntity.ok(ApiResponse.ok(null, "칩 잔액이 반영되었습니다."));
    }

    @GetMapping("/sales/summary")
    public ResponseEntity<ApiResponse> getSalesSummary(HttpSession session) {
        AuthHelper.requireAdmin(session);
        return ResponseEntity.ok(ApiResponse.ok(adminService.getSalesSummary()));
    }

    @GetMapping("/logs")
    public ResponseEntity<ApiResponse<List>> getAuditLogs(
            @RequestParam(required = false) String actionType,
            HttpSession session) {
        AuthHelper.requireAdmin(session);
        return ResponseEntity.ok(ApiResponse.ok(adminService.getAuditLogs(actionType)));
    }

    @GetMapping("/chip-transactions")
    public ResponseEntity<ApiResponse<List>> getChipTransactions(
            @RequestParam(required = false) String txType,
            @RequestParam(required = false) Long minAmount,
            HttpSession session) {
        AuthHelper.requireAdmin(session);
        return ResponseEntity.ok(ApiResponse.ok(adminService.getChipTransactions(txType, minAmount)));
    }

    @GetMapping("/inquiries")
    public ResponseEntity<ApiResponse<List>> getInquiries(
            @RequestParam(required = false) String status,
            HttpSession session) {
        AuthHelper.requireAdmin(session);
        return ResponseEntity.ok(ApiResponse.ok(adminService.getInquiries(status)));
    }

    @PostMapping("/inquiries/{inquiryId}/reply")
    public ResponseEntity<ApiResponse<Void>> replyInquiry(
            @PathVariable Long inquiryId,
            @RequestBody Map body,
            HttpSession session,
            HttpServletRequest request) {
        Long adminId = AuthHelper.getLoginUserId(session);
        AuthHelper.requireAdmin(session);
        String reply = String.valueOf(body.get("adminReply"));
        String status = body.get("status") != null ? String.valueOf(body.get("status")) : "ANSWERED";
        adminService.replyInquiry(adminId, inquiryId, reply, status, request.getRemoteAddr());
        return ResponseEntity.ok(ApiResponse.ok(null, "문의 답변이 저장되었습니다."));
    }

    @GetMapping("/operations/overview")
    public ResponseEntity<ApiResponse> getOperationsOverview(HttpSession session) {
        AuthHelper.requireAdmin(session);
        return ResponseEntity.ok(ApiResponse.ok(adminService.getOperationsOverview()));
    }

    @PatchMapping("/rooms/{roomId}/status")
    public ResponseEntity<ApiResponse<Void>> updateRoomStatus(
            @PathVariable Long roomId,
            @RequestBody Map body,
            HttpSession session,
            HttpServletRequest request) {
        Long adminId = AuthHelper.getLoginUserId(session);
        AuthHelper.requireAdmin(session);
        String status = String.valueOf(body.get("status"));
        adminService.updateRoomStatus(adminId, roomId, status, request.getRemoteAddr());
        return ResponseEntity.ok(ApiResponse.ok(null, "방 상태가 변경되었습니다."));
    }

    @PatchMapping("/games/{gameCode}/config")
    public ResponseEntity<ApiResponse<Void>> updateGameConfig(
            @PathVariable("gameCode") String gameCode,
            @RequestBody Map body,
            HttpSession session,
            HttpServletRequest request) {
        Long adminId = AuthHelper.getLoginUserId(session);
        AuthHelper.requireAdmin(session);
        adminService.updateGameConfig(adminId, gameCode, body, request.getRemoteAddr());
        return ResponseEntity.ok(ApiResponse.ok(null, "게임 설정이 저장되었습니다."));
    }

    @PutMapping("/notice")
    public ResponseEntity<ApiResponse<Void>> saveNotice(
            @RequestBody Map body,
            HttpSession session,
            HttpServletRequest request) {
        Long adminId = AuthHelper.getLoginUserId(session);
        AuthHelper.requireAdmin(session);
        adminService.saveNotice(adminId, body, request.getRemoteAddr());
        return ResponseEntity.ok(ApiResponse.ok(null, "공지 사항이 반영되었습니다."));
    }

    @GetMapping("/layout")
    public ResponseEntity<ApiResponse> getLayout(HttpSession session) {
        AuthHelper.requireAdmin(session);
        return ResponseEntity.ok(ApiResponse.ok(adminService.getLayout()));
    }

    @PostMapping("/layout/placements")
    public ResponseEntity<ApiResponse> createPlacement(
            @RequestBody Map body,
            HttpSession session,
            HttpServletRequest request) {
        Long adminId = AuthHelper.getLoginUserId(session);
        AuthHelper.requireAdmin(session);
        return ResponseEntity.ok(ApiResponse.ok(
                adminService.createPlacement(adminId, body, request.getRemoteAddr()),
                "3D 오브젝트가 추가되었습니다."));
    }

    @PutMapping("/layout/placements")
    public ResponseEntity<ApiResponse<Void>> savePlacements(
            @RequestBody List placements,
            HttpSession session,
            HttpServletRequest request) {
        Long adminId = AuthHelper.getLoginUserId(session);
        AuthHelper.requireAdmin(session);
        adminService.savePlacements(adminId, placements, request.getRemoteAddr());
        return ResponseEntity.ok(ApiResponse.ok(null, "배치 정보가 저장되었습니다."));
    }

    @DeleteMapping("/layout/placements/{placementId}")
    public ResponseEntity<ApiResponse<Void>> deletePlacement(
            @PathVariable Long placementId,
            HttpSession session,
            HttpServletRequest request) {
        Long adminId = AuthHelper.getLoginUserId(session);
        AuthHelper.requireAdmin(session);
        adminService.deletePlacement(adminId, placementId, request.getRemoteAddr());
        return ResponseEntity.ok(ApiResponse.ok(null, "배치 오브젝트가 삭제되었습니다."));
    }
}