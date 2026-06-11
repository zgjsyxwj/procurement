package com.cdp.ecosaas.procurement.supplier.shared;

import lombok.Getter;

/**
 * 供应商模块错误码（结构化）。
 * <p>
 * 错误码格式 {@code SUPPLIER.{CODE}}：1xxx 客户端错误（4xx）、2xxx 服务端错误（5xx）、3xxx 第三方。
 * 携带可读 {@code message} 标识符用于日志检索与监控。
 */
@Getter
public enum SupplierErrorCode {

    // ---------- 1xxx 客户端错误 ----------
    CONTACT_ACCOUNT_CONFLICT("SUPPLIER.1001", "CONTACT_ACCOUNT_CONFLICT");

    private final String code;
    private final String message;

    SupplierErrorCode(String code, String message) {
        this.code = code;
        this.message = message;
    }
}
