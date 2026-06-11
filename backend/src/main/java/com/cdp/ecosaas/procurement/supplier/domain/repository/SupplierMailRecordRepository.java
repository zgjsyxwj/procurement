package com.cdp.ecosaas.procurement.supplier.domain.repository;

import com.cdp.ecosaas.procurement.supplier.domain.model.MailType;

/**
 * 供应商邮件记录仓储端口（领域层）。
 * <p>
 * 写入即按 event_key 去重（自动通知类传非空 event_key；邀请/提醒类传 null）；记录初始状态 PENDING，
 * 真实投递与状态回写由 dispatch 用例承担。
 */
public interface SupplierMailRecordRepository {

    /** 登记一条待发送邮件记录（PENDING）；event_key 非空且已存在则忽略（去重）。 */
    void record(Long supplierId, MailType mailType, String eventKey, String recipient, String subject);

    /** 将指定邮件记录回写为投递成功（SUCCESS），并记录发送时间。 */
    void markSuccess(Long mailRecordId);
}
