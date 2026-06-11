package com.cdp.ecosaas.procurement.auth.application.command;

/**
 * 重置初始密码结果。
 * <p>
 * {@code initialPasswordPlain} 为新初始密码明文，仅在当次事务链路返回（用于重发邀请邮件），不落库〔Q20〕。
 *
 * @param userId               供应商用户ID
 * @param initialPasswordPlain 新初始密码明文（仅当次链路存在）
 */
public record InitialPasswordResult(Long userId, String initialPasswordPlain) {
}
