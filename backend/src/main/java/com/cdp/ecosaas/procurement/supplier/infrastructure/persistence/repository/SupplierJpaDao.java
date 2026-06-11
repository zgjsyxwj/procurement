package com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.repository;

import com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.entity.SupplierEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/**
 * 供应商主数据 Spring Data JPA 数据访问接口。
 */
public interface SupplierJpaDao extends JpaRepository<SupplierEntity, Long> {

    @Query(value = "SELECT nextval('supplier_code_seq')", nativeQuery = true)
    long nextSupplierCodeSequence();
}
