package com.cdp.ecosaas.procurement.supplier.domain.port;

/**
 * 供应商邮件发送端口（领域层）。
 * <p>
 * 真实投递由基础设施 {@code SmtpEmailAdapter} 经全局 {@code JavaMailSender} 完成；
 * 投递失败抛 {@link SupplierMailException}，由调用方记录 FAILED。
 */
public interface SupplierEmailPort {

    /**
     * 发送供应商入驻邀请邮件：含登录地址、登录手机号、初始密码及「以最新邮件为准」提示〔FR-007/Q20〕。
     *
     * @param email           收件人邮箱
     * @param name            收件人姓名
     * @param phone           登录手机号
     * @param initialPassword 初始密码明文（仅当次链路）
     * @throws SupplierMailException 投递失败
     */
    void sendInvitation(String email, String name, String phone, String initialPassword);
}
