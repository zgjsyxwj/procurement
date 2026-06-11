package com.cdp.ecosaas.procurement.supplier.application.command;

import com.cdp.ecosaas.procurement.supplier.domain.model.SupplierCategory;

import java.util.List;

/**
 * 创建供应商命令（采购员/经理发起）〔FR-001/002〕。
 * <p>
 * {@code contactName/contactPhone/contactEmail} 为主要联系人，同时用于开通供应商登录账号；
 * {@code invite=true} 表示「保存并邀请」，false 表示「仅保存」。
 */
public record CreateSupplierCommand(
        String name,
        SupplierCategory category,
        List<String> serviceScenes,
        String contactName,
        String contactPhone,
        String contactEmail,
        boolean invite
) {
    public CreateSupplierCommand {
        serviceScenes = List.copyOf(serviceScenes);
    }
}
