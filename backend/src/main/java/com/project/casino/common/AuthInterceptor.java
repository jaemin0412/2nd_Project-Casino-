package com.project.casino.common;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

import org.springframework.web.servlet.HandlerInterceptor;


import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.casino.service.AccountRecoveryService;

public class AuthInterceptor implements HandlerInterceptor {

    public static final String SESSION_USER_ID = "LOGIN_USER_ID";
    public static final String SESSION_USER_ROLE = "LOGIN_USER_ROLE";

    public static final String SESSION_CREDENTIAL_VERSION = "LOGIN_CREDENTIAL_VERSION";

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
    private final AccountRecoveryService recovery;

    public AuthInterceptor(AccountRecoveryService recovery) {
        this.recovery = recovery;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        // CORS 사전 요청 허용
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        // 공개 게임 및 방 목록은 인증 없이 조회할 수 있습니다.
        if ("GET".equalsIgnoreCase(request.getMethod()) && isPublicGetPath(request)) {
            return true;
        }

        HttpSession session = request.getSession(false);
        Object userIdObj = (session != null) ? session.getAttribute(SESSION_USER_ID) : null;

        if (!(userIdObj instanceof Number)
                || !recovery.hasCurrentCredentials(((Number) userIdObj).longValue(),
                        session.getAttribute(SESSION_CREDENTIAL_VERSION))) {
            if (session != null && userIdObj != null) session.invalidate();
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=UTF-8");
            ApiResponse<Void> failBody = ApiResponse.fail("로그인이 필요합니다.");
            response.getWriter().write(OBJECT_MAPPER.writeValueAsString(failBody));
            return false;
        }
        
        // 관리자 메뉴는 관리자 세션만 사용할 수 있습니다.
        String uri = request.getRequestURI();
        if (uri.contains("/api/admin/")) {
            Object role = session.getAttribute(SESSION_USER_ROLE);
            if (!"ADMIN".equals(String.valueOf(role))) {
                throw new SecurityException("관리자 권한이 필요한 요청입니다.");
            }
        }

        request.setAttribute("loginUserId", userIdObj);
        return true;
    }

    private boolean isPublicGetPath(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String contextPath = request.getContextPath();
        String path = (contextPath != null && !contextPath.isEmpty() && uri.startsWith(contextPath))
                ? uri.substring(contextPath.length())
                : uri;

        if ("/api/games".equals(path) || "/api/rooms".equals(path)) {
            return true;
        }
        return false;
    }
}
