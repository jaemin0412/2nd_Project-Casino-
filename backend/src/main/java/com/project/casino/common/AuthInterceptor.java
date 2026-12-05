package com.project.casino.common;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

import org.springframework.web.servlet.HandlerInterceptor;

import com.fasterxml.jackson.databind.ObjectMapper;

public class AuthInterceptor implements HandlerInterceptor {

    public static final String SESSION_USER_ID = "LOGIN_USER_ID";
    public static final String SESSION_USER_ROLE = "LOGIN_USER_ROLE";

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        // CORS Preflight 요청은 통과
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        // 카탈로그 / 로비 목록 등 공개 GET 엔드포인트는 비로그인 허용
        if ("GET".equalsIgnoreCase(request.getMethod()) && isPublicGetPath(request)) {
            return true;
        }

        HttpSession session = request.getSession(false);
        Object userIdObj = (session != null) ? session.getAttribute(SESSION_USER_ID) : null;

        if (userIdObj == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=UTF-8");
            ApiResponse<Void> failBody = ApiResponse.fail("로그인이 필요합니다.");
            response.getWriter().write(OBJECT_MAPPER.writeValueAsString(failBody));
            return false;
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

        if ("/api/games".equals(path) || "/api/rooms".equals(path) || "/api/items".equals(path)) {
            return true;
        }
        // 단일 아이템 상세 조회(/api/items/{itemCode})는 공개, 인벤토리(/api/items/inventory/...)는 보호
        if (path.startsWith("/api/items/") && !path.startsWith("/api/items/inventory/")) {
            return true;
        }
        return false;
    }
}