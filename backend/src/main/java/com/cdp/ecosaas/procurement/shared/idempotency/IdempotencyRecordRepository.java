package com.cdp.ecosaas.procurement.shared.idempotency;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/**
 * 幂等记录 Spring Data JPA 数据访问接口（shared_idempotency_record）。
 */
public interface IdempotencyRecordRepository extends JpaRepository<IdempotencyRecord, Long> {

    Optional<IdempotencyRecord> findByIdemKey(String idemKey);
}
