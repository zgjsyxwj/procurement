package com.cdp.ecosaas.procurement.supplier.domain.repository;

import com.cdp.ecosaas.procurement.supplier.domain.model.ContactInfo;
import com.cdp.ecosaas.procurement.supplier.domain.model.Supplier;

import java.util.Optional;

/**
 * 供应商聚合仓储端口（领域层）。
 * <p>
 * 创建流程需在同一用例事务内落库供应商主数据、主要联系人与采购员管理关系，
 * 故本端口聚合三者的写入入口；基础设施层负责实体组装与 JPA 委派。
 */
public interface SupplierRepository {

    /** 取供应商编码发号序列 supplier_code_seq 的下一个值（VD 编码由 SupplierCode 格式化）〔Q35〕。 */
    long nextSupplierCodeSequence();

    /** 保存供应商主数据；新建返回带生成 id 的聚合。 */
    Supplier save(Supplier supplier);

    Optional<Supplier> findById(Long id);

    /** 落库主要联系人（is_primary=true）。 */
    void savePrimaryContact(Long supplierId, String name, ContactInfo contact);

    /** 落库采购员-供应商管理关系。 */
    void saveBuyerRelation(Long buyerId, Long supplierId, String source);
}
