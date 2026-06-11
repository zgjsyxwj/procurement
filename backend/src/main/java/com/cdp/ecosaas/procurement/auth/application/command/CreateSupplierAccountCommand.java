package com.cdp.ecosaas.procurement.auth.application.command;

/**
 * 创建供应商登录账号命令（auth 对内协作接口，供 supplier 模块调用）〔FR-003〕。
 *
 * @param name       联系人姓名
 * @param phone      登录手机号（全局唯一）
 * @param email      邮箱
 * @param supplierId 关联供应商企业ID
 */
public record CreateSupplierAccountCommand(String name, String phone, String email, Long supplierId) {
}
