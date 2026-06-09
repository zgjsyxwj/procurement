package com.cdp.ecosaas.procurement.auth.application.command;

/**
 * 管理员重置密码命令
 */
public record AdminResetPasswordCommand(Long targetUserId) {
}
