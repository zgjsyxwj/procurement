package com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.repository;

import com.cdp.ecosaas.procurement.supplier.domain.model.ContactInfo;
import com.cdp.ecosaas.procurement.supplier.domain.model.Supplier;
import com.cdp.ecosaas.procurement.supplier.domain.repository.SupplierRepository;
import com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.entity.SupplierBuyerRelationEntity;
import com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.entity.SupplierContactEntity;
import com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.entity.SupplierEntity;
import com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.mapper.SupplierMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * SupplierRepository 领域端口的 JPA 实现。
 * <p>
 * 委托 Spring Data JPA DAO 执行持久化，经 SupplierMapper 在领域对象与实体间转换；
 * 主要联系人与管理关系暂无领域聚合模型，由本实现直接组装实体。
 */
@Repository
@RequiredArgsConstructor
public class JpaSupplierRepository implements SupplierRepository {

    private final SupplierJpaDao supplierJpaDao;
    private final SupplierContactJpaDao contactJpaDao;
    private final SupplierBuyerRelationJpaDao relationJpaDao;
    private final SupplierMapper mapper;

    @Override
    public long nextSupplierCodeSequence() {
        return supplierJpaDao.nextSupplierCodeSequence();
    }

    @Override
    public Supplier save(Supplier supplier) {
        SupplierEntity entity;
        if (supplier.getId() != null) {
            entity = supplierJpaDao.findById(supplier.getId())
                    .orElseGet(() -> mapper.toEntity(supplier));
            mapper.updateEntity(supplier, entity);
        } else {
            entity = mapper.toEntity(supplier);
        }
        return mapper.toDomain(supplierJpaDao.save(entity));
    }

    @Override
    public Optional<Supplier> findById(Long id) {
        return supplierJpaDao.findById(id).map(mapper::toDomain);
    }

    @Override
    public void savePrimaryContact(Long supplierId, String name, ContactInfo contact) {
        contactJpaDao.save(SupplierContactEntity.builder()
                .supplierId(supplierId)
                .name(name)
                .phone(contact.phone())
                .email(contact.email())
                .primary(true)
                .build());
    }

    @Override
    public void saveBuyerRelation(Long buyerId, Long supplierId, String source) {
        relationJpaDao.save(SupplierBuyerRelationEntity.builder()
                .buyerId(buyerId)
                .supplierId(supplierId)
                .source(source)
                .build());
    }
}
