package com.cdp.ecosaas.procurement.shared.util;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * 安全工具类（跨模块共享）。
 * <p>
 * 提供从 SecurityContext 中获取当前用户信息的便捷方法。
 * 所有模块的 Controller 可使用此工具类获取当前操作人信息。
 */
public final class SecurityUtils {

    private SecurityUtils() {
    }

    /**
     * 获取当前登录用户ID。
     *
     * @return 用户ID，未认证时返回 null
     */
    public static Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getPrincipal() == null) {
            return null;
        }
        try {
            return Long.parseLong((String) auth.getPrincipal());
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * 获取当前登录用户角色。
     *
     * @return 角色字符串（如 "SYSTEM_ADMIN"、"PROCUREMENT_MANAGER"、"BUYER"、"BUSINESS_USER"、"SUPPLIER"），
     * 未认证时返回 null
     */
    public static String getCurrentUserRole() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getAuthorities() == null) {
            return null;
        }
        return auth.getAuthorities().stream()
                .map(a -> a.getAuthority().replace("ROLE_", ""))
                .findFirst()
                .orElse(null);
    }

    /**
     * 判断当前用户是否已认证。
     */
    public static boolean isAuthenticated() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.isAuthenticated() && auth.getPrincipal() != null;
    }

    /**
     * 判断当前用户是否为系统管理员。
     * <p>
     * 仅系统管理员（{@code SYSTEM_ADMIN}）可执行账号管理、审计日志查看、系统配置等系统管理操作。
     */
    public static boolean isSystemAdmin() {
        return "SYSTEM_ADMIN".equals(getCurrentUserRole());
    }

    /**
     * 判断当前用户是否为采购经理。
     * <p>
     * 采购经理（{@code PROCUREMENT_MANAGER}）默认拥有采购员的全部业务权限，且数据范围为全量业务数据。
     */
    public static boolean isProcurementManager() {
        return "PROCUREMENT_MANAGER".equals(getCurrentUserRole());
    }
}
