package com.cdp.ecosaas.procurement.supplier.domain.model;

/**
 * 供应商编码值对象：`VD` + 7 位补零（无空格）〔Q35〕。
 * <p>
 * 起始/步长由 DB 序列 supplier_code_seq 单一来源，本值对象只负责格式化。
 */
public record SupplierCode(String value) {

    public static SupplierCode of(long seq) {
        return new SupplierCode("VD" + String.format("%07d", seq));
    }
}
