package com.project.casino.controller;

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
import com.project.casino.common.AuthInterceptor;
import com.project.casino.dto.UserDto;
import com.project.casino.service.AuthService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserDto>> register(@RequestBody UserDto req, HttpSession session) {
        UserDto created = authService.register(req);
        session.setAttribute(AuthInterceptor.SESSION_USER_ID, created.getUserId());
        session.setAttribute(AuthInterceptor.SESSION_USER_ROLE, created.getRole());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "회원가입이 완료되었습니다."));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<UserDto>> login(@RequestBody UserDto req, HttpSession session) {
        UserDto user = authService.login(req.getEmail(), req.getPassword());
        session.setAttribute(AuthInterceptor.SESSION_USER_ID, user.getUserId());
        session.setAttribute(AuthInterceptor.SESSION_USER_ROLE, user.getRole());
        return ResponseEntity.ok(ApiResponse.ok(user, "로그인에 성공했습니다."));
    }

    @PostMapping("/verify-adult")
    public ResponseEntity<ApiResponse<UserDto>> verifyAdult(@RequestBody UserDto req, HttpSession session) {
        UserDto verifiedUser = authService.verifyAdultByCredentials(
                req.getEmail(), req.getPassword(), req.getBirthDate());
        session.setAttribute(AuthInterceptor.SESSION_USER_ID, verifiedUser.getUserId());
        session.setAttribute(AuthInterceptor.SESSION_USER_ROLE, verifiedUser.getRole());
        return ResponseEntity.ok(ApiResponse.ok(verifiedUser, "성인인증이 완료되었습니다."));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(HttpSession session) {
        if (session != null) {
            session.invalidate();
        }
        return ResponseEntity.ok(ApiResponse.ok(null, "로그아웃되었습니다."));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserDto>> getMyProfile(HttpSession session) {
        Long userId = AuthHelper.getLoginUserId(session);
        UserDto user = authService.getUserProfile(userId);
        return ResponseEntity.ok(ApiResponse.ok(user));
    }

    @GetMapping("/users/{userId}")
    public ResponseEntity<ApiResponse<UserDto>> getProfile(@PathVariable("userId") Long userId, HttpSession session) {
        AuthHelper.requireSelfOrAdmin(session, userId);
        UserDto user = authService.getUserProfile(userId);
        return ResponseEntity.ok(ApiResponse.ok(user));
    }
}