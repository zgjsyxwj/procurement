package com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.repository;

import com.cdp.ecosaas.procurement.supplier.domain.model.MailType;
import com.cdp.ecosaas.procurement.supplier.domain.repository.SupplierMailRecordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

/**
 * SupplierMailRecordRepository 领域端口的 JPA 实现：委托原生去重 INSERT。
 */
@Repository
@RequiredArgsConstructor
public class JpaSupplierMailRecordRepository implements SupplierMailRecordRepository {

    private final SupplierMailRecordJpaDao dao;

    @Override
    public void record(Long supplierId, MailType mailType, String eventKey, String recipient, String subject) {
        dao.insertIfAbsent(supplierId, mailType.name(), eventKey, recipient, subject);
    }

    @Override
    public void markSuccess(Long mailRecordId) {
        dao.markSuccess(mailRecordId);
    }
}
