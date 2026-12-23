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
import org.springframework.web.bind.annotation.RequestParam;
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

    @PostMapping("/email-availability")
    public ApiResponse<Boolean> emailAvailability(@RequestBody UserDto req) {
        return ApiResponse.ok(authService.isEmailAvailable(req.getEmail()));
    }

    @GetMapping("/signup-password-policy")
    public ApiResponse<Integer> signupPasswordPolicy() {
        return ApiResponse.ok(authService.getMinimumPasswordLength());
    }

    @GetMapping("/login-name-availability")
    public ApiResponse<Boolean> loginNameAvailability(@RequestParam("loginName") String loginName) {
        return ApiResponse.ok(authService.isLoginNameAvailable(loginName));
    }

    @GetMapping("/nickname-availability")
    public ApiResponse<Boolean> nicknameAvailability(@RequestParam("nickname") String nickname) {
        return ApiResponse.ok(authService.isNicknameAvailable(nickname));
    }
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserDto>> register(@RequestBody UserDto req, HttpSession session) {
        UserDto created = authService.register(req);
        session.setAttribute(AuthInterceptor.SESSION_USER_ID, created.getUserId());
        session.setAttribute(AuthInterceptor.SESSION_USER_ROLE, created.getRole());
        session.setAttribute(AuthInterceptor.SESSION_CREDENTIAL_VERSION, created.getCredentialVersion());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "ȸ�������� �Ϸ�Ǿ����ϴ�."));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<UserDto>> login(@RequestBody UserDto req, HttpSession session) {
        UserDto user = authService.login(req.getEmail(), req.getLoginName(), req.getPassword());
        session.setAttribute(AuthInterceptor.SESSION_USER_ID, user.getUserId());
        session.setAttribute(AuthInterceptor.SESSION_USER_ROLE, user.getRole());
        session.setAttribute(AuthInterceptor.SESSION_CREDENTIAL_VERSION, user.getCredentialVersion());
        return ResponseEntity.ok(ApiResponse.ok(user, "�α��ο� �����߽��ϴ�."));
    }

    @PostMapping("/verify-adult")
    public ResponseEntity<ApiResponse<UserDto>> verifyAdult(@RequestBody UserDto req, HttpSession session) {
        UserDto verifiedUser = authService.verifyAdultByCredentials(
                req.getEmail(), req.getPassword(), req.getBirthDate());
        session.setAttribute(AuthInterceptor.SESSION_USER_ID, verifiedUser.getUserId());
        session.setAttribute(AuthInterceptor.SESSION_USER_ROLE, verifiedUser.getRole());
        session.setAttribute(AuthInterceptor.SESSION_CREDENTIAL_VERSION, verifiedUser.getCredentialVersion());
        return ResponseEntity.ok(ApiResponse.ok(verifiedUser, "���������� �Ϸ�Ǿ����ϴ�."));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(HttpSession session) {
        if (session != null) {
            session.invalidate();
        }
        return ResponseEntity.ok(ApiResponse.ok(null, "�α׾ƿ��Ǿ����ϴ�."));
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