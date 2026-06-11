package com.cdp.ecosaas.procurement.supplier.application.usecase;

import com.cdp.ecosaas.procurement.supplier.application.event.SupplierInvitationMailRequestedEvent;
import com.cdp.ecosaas.procurement.supplier.domain.port.SupplierEmailPort;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * 供应商邮件派发用例〔Q25/Q36，安全敏感〕。
 * <p>
 * 以 {@code @TransactionalEventListener(AFTER_COMMIT)} 在业务事务提交后触发真实投递，与主业务事务解耦
 * （事务内禁发邮件，见 {@code coding-rules.md}）：邮件发送在无环境事务下进行，投递成功后经
 * application 层事务边界 {@link SupplierMailRecorder#markSuccess(Long)} 回写 {@code mail_record=SUCCESS}。
 * <p>
 * 不重试——邀请类失败靠手动重发兜底〔Q25〕。
 */
@Service
@RequiredArgsConstructor
public class DispatchSupplierMailUseCase {

    private final SupplierEmailPort emailPort;
    private final SupplierMailRecorder mailRecorder;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void execute(SupplierInvitationMailRequestedEvent event) {
        emailPort.sendInvitation(event.email(), event.name(), event.phone(), event.initialPassword());
        mailRecorder.markSuccess(event.mailRecordId());
    }
}
