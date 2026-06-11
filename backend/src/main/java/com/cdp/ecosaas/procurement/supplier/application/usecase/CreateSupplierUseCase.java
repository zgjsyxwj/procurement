package com.cdp.ecosaas.procurement.supplier.application.usecase;

import com.cdp.ecosaas.procurement.auth.application.command.CreateSupplierAccountCommand;
import com.cdp.ecosaas.procurement.auth.application.service.SupplierAccountService;
import com.cdp.ecosaas.procurement.shared.exception.BusinessException;
import com.cdp.ecosaas.procurement.shared.idempotency.IdempotencyGuard;
import com.cdp.ecosaas.procurement.supplier.application.command.CreateSupplierCommand;
import com.cdp.ecosaas.procurement.supplier.domain.model.ContactInfo;
import com.cdp.ecosaas.procurement.supplier.domain.model.Supplier;
import com.cdp.ecosaas.procurement.supplier.domain.model.SupplierCode;
import com.cdp.ecosaas.procurement.supplier.domain.repository.SupplierRepository;
import com.cdp.ecosaas.procurement.supplier.shared.SupplierErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 创建供应商用例：编排供应商主数据、主要联系人、采购员管理关系与登录账号的落库〔FR-001~005〕。
 * <p>
 * 唯一公开入口 {@code execute}〔Q32 useCase-per-class〕。邀请类副作用（重置初始密码 + 邮件记录）
 * 由 SendInvitation / 端到端流程承载（T040/T046），本用例聚焦创建核心编排。
 */
@Service
@RequiredArgsConstructor
public class CreateSupplierUseCase {

    private final SupplierRepository supplierRepository;
    private final SupplierAccountService supplierAccountService;
    private final IdempotencyGuard idempotencyGuard;

    @Transactional
    public Long execute(CreateSupplierCommand cmd, Long operatorId, String idempotencyKey) {
        return idempotencyGuard.execute(idempotencyKey, String.valueOf(cmd.hashCode()), Long.class,
                () -> create(cmd, operatorId));
    }

    private Long create(CreateSupplierCommand cmd, Long operatorId) {
        long seq = supplierRepository.nextSupplierCodeSequence();
        Supplier supplier = Supplier.create(cmd.name(), cmd.category(), cmd.serviceScenes(), cmd.invite());
        supplier.assignCode(SupplierCode.of(seq).value());
        Supplier saved = supplierRepository.save(supplier);

        supplierRepository.savePrimaryContact(
                saved.getId(), cmd.contactName(), ContactInfo.of(cmd.contactPhone(), cmd.contactEmail()));
        supplierRepository.saveBuyerRelation(operatorId, saved.getId(), "CREATED");

        try {
            supplierAccountService.createSupplierAccount(new CreateSupplierAccountCommand(
                    cmd.contactName(), cmd.contactPhone(), cmd.contactEmail(), saved.getId()));
        } catch (BusinessException e) {
            throw new BusinessException(
                    SupplierErrorCode.CONTACT_ACCOUNT_CONFLICT.getCode(),
                    SupplierErrorCode.CONTACT_ACCOUNT_CONFLICT.getMessage(),
                    e.getMessage(), e);
        }

        return saved.getId();
    }
}
