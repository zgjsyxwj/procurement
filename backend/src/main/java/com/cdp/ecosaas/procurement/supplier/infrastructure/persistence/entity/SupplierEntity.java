package com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 供应商主数据 JPA 实体，映射 supplier_master 表。
 */
@Entity
@Table(name = "supplier_master")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SupplierEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "supplier_code", nullable = false, length = 16)
    private String supplierCode;

    @Column(name = "name", nullable = false, length = 128)
    private String name;

    @Column(name = "category", nullable = false, length = 16)
    private String category;

    @Column(name = "status", nullable = false, length = 20)
    private String status;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "service_scenes")
    private List<String> serviceScenes;

    @Column(name = "legal_representative", length = 64)
    private String legalRepresentative;

    @Column(name = "registered_at")
    private LocalDate registeredAt;

    @Column(name = "registered_capital")
    private BigDecimal registeredCapital;

    @Column(name = "company_address", length = 255)
    private String companyAddress;

    @Column(name = "general_taxpayer")
    private Boolean generalTaxpayer;

    @Column(name = "business_scope", length = 1000)
    private String businessScope;

    @Column(name = "enterprise_nature_code", length = 32)
    private String enterpriseNatureCode;

    @Column(name = "sales_model_code", length = 32)
    private String salesModelCode;

    @Column(name = "coverage_area", length = 255)
    private String coverageArea;

    @Column(name = "annual_revenue")
    private BigDecimal annualRevenue;

    @Column(name = "employee_count")
    private Integer employeeCount;

    @Column(name = "key_customers", length = 500)
    private String keyCustomers;

    @Column(name = "invite_status", nullable = false, length = 16)
    private String inviteStatus;

    @Column(name = "last_invited_at")
    private LocalDateTime lastInvitedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "created_by", length = 64)
    private String createdBy;

    @Column(name = "updated_by", length = 64)
    private String updatedBy;

    @Version
    @Column(name = "version", nullable = false)
    private int version;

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
