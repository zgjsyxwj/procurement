package com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.repository;

import com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.entity.SupplierBuyerRelationEntity;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * 采购员-供应商管理关系 Spring Data JPA 数据访问接口。
 */
public interface SupplierBuyerRelationJpaDao extends JpaRepository<SupplierBuyerRelationEntity, Long> {
}
