package com.cdp.ecosaas.procurement.supplier.application.usecase;

import com.cdp.ecosaas.procurement.supplier.domain.model.MailType;
import com.cdp.ecosaas.procurement.supplier.domain.repository.SupplierMailRecordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 供应商邮件记录器（被多个用例复用的 application 协作者，非用例入口）〔Q25/plan §Design〕。
 * <p>
 * 在调用方业务事务内登记待发送邮件记录，自动通知类按 event_key 去重；
 * 真实投递经 AFTER_COMMIT 由 {@code DispatchSupplierMailUseCase} 触发，与主业务事务解耦。
 */
@Service
@RequiredArgsConstructor
public class SupplierMailRecorder {

    private final SupplierMailRecordRepository repository;

    public void record(Long supplierId, MailType mailType, String eventKey, String recipient, String subject) {
        repository.record(supplierId, mailType, eventKey, recipient, subject);
    }

    /**
     * 投递成功后回写邮件记录状态（SUCCESS）。
     * <p>
     * 由 dispatch 用例在 AFTER_COMMIT 阶段调用（此时无环境事务），故在 application 层独立开启事务完成回写。
     */
    @Transactional
    public void markSuccess(Long mailRecordId) {
        repository.markSuccess(mailRecordId);
    }
}
