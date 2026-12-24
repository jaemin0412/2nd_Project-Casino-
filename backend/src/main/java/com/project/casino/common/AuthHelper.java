package com.project.casino.common;

import javax.servlet.http.HttpSession;

public final class AuthHelper {

    private AuthHelper() {}

    public static Long getLoginUserId(HttpSession session) {
        if (session == null) {
            throw new SecurityException("로그인이 필요합니다.");
        }
        Object userIdObj = session.getAttribute(AuthInterceptor.SESSION_USER_ID);
        if (userIdObj == null) {
            throw new SecurityException("로그인이 필요합니다.");
        }
        return ((Number) userIdObj).longValue();
    }

    public static boolean isAdmin(HttpSession session) {
        if (session == null) {
            return false;
        }
        Object roleObj = session.getAttribute(AuthInterceptor.SESSION_USER_ROLE);
        return roleObj != null && "ADMIN".equalsIgnoreCase(String.valueOf(roleObj));
    }

    public static Long resolveSelfOrAdminUserId(HttpSession session, Long requestedUserId) {
        Long loginUserId = getLoginUserId(session);
        if (requestedUserId == null) {
            return loginUserId;
        }
        if (!loginUserId.equals(requestedUserId) && !isAdmin(session)) {
            throw new SecurityException("본인 계정으로만 요청할 수 있습니다.");
        }
        return requestedUserId;
    }

    public static void requireSelfOrAdmin(HttpSession session, Long targetUserId) {
        if (targetUserId == null) {
            throw new IllegalArgumentException("회원 ID는 필수입니다.");
        }
        resolveSelfOrAdminUserId(session, targetUserId);
    }

    public static void requireAdmin(HttpSession session) {
        getLoginUserId(session);
        if (!isAdmin(session)) {
            throw new SecurityException("관리자(ADMIN) 권한이 필요합니다.");
        }
    }
}