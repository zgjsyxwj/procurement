package com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/**
 * 供应商邮件发送记录 JPA 实体，映射 supplier_mail_record 表〔Q25〕。
 * <p>
 * 仅 created_at/updated_at 审计列（无 version、无 created_by/updated_by，与 V4 一致）。
 * 写入走 {@code SupplierMailRecordJpaDao} 的原生 {@code INSERT ... ON CONFLICT} 去重，本实体供读取与 schema 校验。
 */
@Entity
@Table(name = "supplier_mail_record")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SupplierMailRecordEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "supplier_id")
    private Long supplierId;

    @Column(name = "mail_type", nullable = false, length = 32)
    private String mailType;

    @Column(name = "event_key", length = 128)
    private String eventKey;

    @Column(name = "recipient", nullable = false, length = 128)
    private String recipient;

    @Column(name = "subject", length = 255)
    private String subject;

    @Column(name = "status", nullable = false, length = 16)
    private String status;

    @Column(name = "error_detail", length = 512)
    private String errorDetail;

    @Column(name = "sent_at")
    private LocalDateTime sentAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
