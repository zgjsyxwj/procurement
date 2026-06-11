package com.cdp.ecosaas.procurement.supplier.domain.model;

/**
 * 供应商主状态机〔本切片五状态，不含已停用, Q6〕。
 */
public enum SupplierStatus {
    CREATED,
    PENDING_ENTRY,
    PENDING_INFO,
    PENDING_REVIEW,
    ACTIVE
}
