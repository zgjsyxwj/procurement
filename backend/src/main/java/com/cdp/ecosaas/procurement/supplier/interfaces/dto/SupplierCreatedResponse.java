package com.cdp.ecosaas.procurement.supplier.interfaces.dto;

/**
 * 创建供应商响应 DTO。
 *
 * @param id      新建供应商企业 ID
 * @param message 操作结果消息
 */
public record SupplierCreatedResponse(Long id, String message) {
}
