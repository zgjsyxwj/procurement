package com.cdp.ecosaas.procurement.auth.application.command;

/**
 * 创建供应商账号结果。
 * <p>
 * {@code initialPasswordPlain} 为初始密码明文，仅在当次事务链路返回（用于邀请邮件），不落库〔Q20〕。
 *
 * @param userId               新建供应商用户ID
 * @param initialPasswordPlain 初始密码明文（仅当次链路存在）
 */
public record SupplierAccountResult(Long userId, String initialPasswordPlain) {
}
