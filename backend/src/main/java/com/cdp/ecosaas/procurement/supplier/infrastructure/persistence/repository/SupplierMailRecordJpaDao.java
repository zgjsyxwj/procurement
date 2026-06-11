package com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.repository;

import com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.entity.SupplierMailRecordEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * 供应商邮件记录 Spring Data JPA 数据访问接口。
 * <p>
 * 写入用原生 {@code INSERT ... ON CONFLICT (event_key) WHERE event_key IS NOT NULL DO NOTHING}：
 * 自动通知类（event_key 非空）按部分唯一索引去重；邀请/提醒类（event_key=NULL）不冲突、始终插入〔Q25〕。
 */
public interface SupplierMailRecordJpaDao extends JpaRepository<SupplierMailRecordEntity, Long> {

    @Modifying
    @Query(value = """
            INSERT INTO supplier_mail_record
                (supplier_id, mail_type, event_key, recipient, subject, status, created_at, updated_at)
            VALUES (:supplierId, :mailType, :eventKey, :recipient, :subject, 'PENDING', now(), now())
            ON CONFLICT (event_key) WHERE event_key IS NOT NULL DO NOTHING
            """, nativeQuery = true)
    int insertIfAbsent(@Param("supplierId") Long supplierId,
                       @Param("mailType") String mailType,
                       @Param("eventKey") String eventKey,
                       @Param("recipient") String recipient,
                       @Param("subject") String subject);

    /** 投递成功回写：status=SUCCESS + sent_at/updated_at=now()〔dispatch AFTER_COMMIT〕。 */
    @Modifying
    @Query(value = """
            UPDATE supplier_mail_record
               SET status = 'SUCCESS', sent_at = now(), updated_at = now()
             WHERE id = :id
            """, nativeQuery = true)
    int markSuccess(@Param("id") Long id);
}
