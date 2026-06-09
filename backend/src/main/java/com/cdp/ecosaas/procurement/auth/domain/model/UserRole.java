package com.cdp.ecosaas.procurement.auth.domain.model;

import lombok.Getter;

/**
 * 用户角色枚举。
 * <p>
 * 内部账号体系包含四种角色（参见 01-auth-permission Requirement 1/2）：
 * <ul>
 *   <li>{@link #SYSTEM_ADMIN} 系统管理员，负责账号管理、审计日志、系统配置；不可访问业务数据</li>
 *   <li>{@link #PROCUREMENT_MANAGER} 采购经理，对全量业务数据拥有采购员权限；不可进行系统管理</li>
 *   <li>{@link #BUYER} 采购员，负责本人管理的供应商及业务流程</li>
 *   <li>{@link #BUSINESS_USER} 业务人员，发起 PR 并查看本人发起的业务进度</li>
 * </ul>
 * 外部账号体系仅有 {@link #SUPPLIER} 角色，使用独立用户表与登录入口。
 */
@Getter
public enum UserRole {

    SYSTEM_ADMIN("系统管理员"),
    PROCUREMENT_MANAGER("采购经理"),
    BUYER("采购员"),
    BUSINESS_USER("业务人员"),
    SUPPLIER("供应商");

    private final String description;

    UserRole(String description) {
        this.description = description;
    }
}
