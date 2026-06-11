package com.cdp.ecosaas.procurement.supplier.application.event;

/**
 * 供应商入驻邀请邮件待发送事件〔Q25/Q36〕。
 * <p>
 * 由 {@code SendInvitationUseCase}（T040）在业务事务内发布；{@code DispatchSupplierMailUseCase} 以
 * {@code @TransactionalEventListener(AFTER_COMMIT)} 监听，在业务事务提交后真实投递（事务内禁发邮件，见 coding-rules）。
 * <p>
 * 初始密码<strong>不落 {@code supplier_mail_record}</strong>（安全），仅经本事件在内存中携带至投递点。
 *
 * @param mailRecordId    待回写状态的 {@code supplier_mail_record} 主键
 * @param email           收件人邮箱
 * @param name            收件人姓名
 * @param phone           登录手机号
 * @param initialPassword 初始密码明文（仅当次链路）
 */
public record SupplierInvitationMailRequestedEvent(
        Long mailRecordId,
        String email,
        String name,
        String phone,
        String initialPassword
) {
}
