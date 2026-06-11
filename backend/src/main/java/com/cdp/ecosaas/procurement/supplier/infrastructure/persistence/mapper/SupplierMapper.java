package com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.mapper;

import com.cdp.ecosaas.procurement.supplier.domain.model.InviteStatus;
import com.cdp.ecosaas.procurement.supplier.domain.model.Supplier;
import com.cdp.ecosaas.procurement.supplier.domain.model.SupplierCategory;
import com.cdp.ecosaas.procurement.supplier.domain.model.SupplierStatus;
import com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.entity.SupplierEntity;
import org.mapstruct.*;

/**
 * Supplier 领域聚合根与 SupplierEntity JPA 实体的双向转换 Mapper。
 * <p>
 * 企业资料明细列（法人 / 注册信息 / 销售模式 等）由后续 User Story（US4 完善资料）的领域字段长出，
 * 本切片领域聚合尚未承载，故在 {@code toEntity} / {@code updateEntity} 中显式 ignore——
 * 既保持构建无 unmapped 警告，又让将来真正遗漏的映射仍能告警。
 */
@Mapper(componentModel = "spring")
public interface SupplierMapper {

    /**
     * JPA 实体 → 领域对象。
     */
    @Mapping(target = "category", source = "category", qualifiedByName = "stringToCategory")
    @Mapping(target = "status", source = "status", qualifiedByName = "stringToStatus")
    @Mapping(target = "inviteStatus", source = "inviteStatus", qualifiedByName = "stringToInviteStatus")
    Supplier toDomain(SupplierEntity entity);

    /**
     * 领域对象 → 新建 JPA 实体。
     * <p>
     * 审计字段（createdAt / updatedAt / createdBy / updatedBy）与乐观锁版本号由 JPA / Repository 管理，此处忽略。
     */
    @Mapping(target = "category", source = "category", qualifiedByName = "categoryToString")
    @Mapping(target = "status", source = "status", qualifiedByName = "statusToString")
    @Mapping(target = "inviteStatus", source = "inviteStatus", qualifiedByName = "inviteStatusToString")
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "updatedBy", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "legalRepresentative", ignore = true)
    @Mapping(target = "registeredAt", ignore = true)
    @Mapping(target = "registeredCapital", ignore = true)
    @Mapping(target = "companyAddress", ignore = true)
    @Mapping(target = "generalTaxpayer", ignore = true)
    @Mapping(target = "businessScope", ignore = true)
    @Mapping(target = "enterpriseNatureCode", ignore = true)
    @Mapping(target = "salesModelCode", ignore = true)
    @Mapping(target = "coverageArea", ignore = true)
    @Mapping(target = "annualRevenue", ignore = true)
    @Mapping(target = "employeeCount", ignore = true)
    @Mapping(target = "keyCustomers", ignore = true)
    SupplierEntity toEntity(Supplier domain);

    /**
     * 领域对象字段更新到已有 JPA 实体（保留 id、version、审计列）。
     */
    @Mapping(target = "category", source = "category", qualifiedByName = "categoryToString")
    @Mapping(target = "status", source = "status", qualifiedByName = "statusToString")
    @Mapping(target = "inviteStatus", source = "inviteStatus", qualifiedByName = "inviteStatusToString")
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "updatedBy", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "legalRepresentative", ignore = true)
    @Mapping(target = "registeredAt", ignore = true)
    @Mapping(target = "registeredCapital", ignore = true)
    @Mapping(target = "companyAddress", ignore = true)
    @Mapping(target = "generalTaxpayer", ignore = true)
    @Mapping(target = "businessScope", ignore = true)
    @Mapping(target = "enterpriseNatureCode", ignore = true)
    @Mapping(target = "salesModelCode", ignore = true)
    @Mapping(target = "coverageArea", ignore = true)
    @Mapping(target = "annualRevenue", ignore = true)
    @Mapping(target = "employeeCount", ignore = true)
    @Mapping(target = "keyCustomers", ignore = true)
    void updateEntity(Supplier domain, @MappingTarget SupplierEntity entity);

    @Named("stringToCategory")
    default SupplierCategory stringToCategory(String category) {
        return category == null ? null : SupplierCategory.valueOf(category);
    }

    @Named("categoryToString")
    default String categoryToString(SupplierCategory category) {
        return category == null ? null : category.name();
    }

    @Named("stringToStatus")
    default SupplierStatus stringToStatus(String status) {
        return status == null ? null : SupplierStatus.valueOf(status);
    }

    @Named("statusToString")
    default String statusToString(SupplierStatus status) {
        return status == null ? null : status.name();
    }

    @Named("stringToInviteStatus")
    default InviteStatus stringToInviteStatus(String inviteStatus) {
        return inviteStatus == null ? null : InviteStatus.valueOf(inviteStatus);
    }

    @Named("inviteStatusToString")
    default String inviteStatusToString(InviteStatus inviteStatus) {
        return inviteStatus == null ? null : inviteStatus.name();
    }
}
