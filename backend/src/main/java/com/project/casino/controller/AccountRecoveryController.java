package com.project.casino.controller;

import java.util.Map;

import javax.servlet.http.HttpServletRequest;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.project.casino.common.ApiResponse;
import com.project.casino.service.AccountRecoveryService;

@RestController
@RequestMapping("/api/auth/recovery")
public class AccountRecoveryController {
    private final AccountRecoveryService recovery;

    public AccountRecoveryController(AccountRecoveryService recovery) {
        this.recovery = recovery;
    }

    @PostMapping("/send-code")
    public ResponseEntity<ApiResponse<Void>> sendCode(@RequestBody RecoveryInput body, HttpServletRequest request) {
        recovery.sendCode(body.email, body.purpose, request.getRemoteAddr());
        return ResponseEntity.accepted().cacheControl(CacheControl.noStore()).body(
                ApiResponse.ok(null, "등록된 이메일이라면 인증번호를 보내드려요."));
    }

    @PostMapping("/verify-code")
    public ResponseEntity<ApiResponse<Map<String, String>>> verifyCode(
            @RequestBody RecoveryInput body, HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.ok(
                recovery.verifyCode(body.email, body.purpose, body.code, request.getRemoteAddr())));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @RequestBody RecoveryInput body, HttpServletRequest request) {
        recovery.resetPassword(body.email, body.resetTicket, body.password, request.getRemoteAddr());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(
                ApiResponse.ok(null, "비밀번호를 변경했어요. 새 비밀번호로 로그인해 주세요."));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiResponse<Void>> recoveryRequestError(ResponseStatusException error) {
        String message = error.getStatus() == HttpStatus.TOO_MANY_REQUESTS
                ? "요청이 많아요. 잠시 후 다시 시도해 주세요."
                : "지금 인증번호를 처리할 수 없어요. 잠시 후 다시 시도해 주세요.";
        return ResponseEntity.status(error.getStatus()).cacheControl(CacheControl.noStore())
                .body(ApiResponse.fail(message));
    }

    public static final class RecoveryInput {
        public String email;
        public String purpose;
        public String code;
        public String resetTicket;
        public String password;
    }
}
