package com.cdp.ecosaas.procurement.supplier.domain.model;

/**
 * 供应商邮件类型〔Q25〕。
 * <p>
 * 自动通知类（ADMISSION_RESULT/CHANGE_SUBMITTED/CHANGE_RESULT/CERT_RESULT）按 event_key 去重；
 * 邀请类（INVITE）与提醒类（ADMISSION_REMINDER）event_key 为 NULL，不参与去重。
 */
public enum MailType {
    INVITE,
    ADMISSION_RESULT,
    CHANGE_SUBMITTED,
    CHANGE_RESULT,
    CERT_RESULT,
    ADMISSION_REMINDER
}
