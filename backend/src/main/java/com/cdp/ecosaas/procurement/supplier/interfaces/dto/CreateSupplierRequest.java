package com.cdp.ecosaas.procurement.supplier.interfaces.dto;

import com.cdp.ecosaas.procurement.supplier.domain.model.SupplierCategory;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.util.List;

/**
 * 创建供应商请求 DTO〔FR-001/002/013/040〕。
 * <p>
 * 服务场景至少一项；联系人手机号/邮箱格式在边界即校验（4xx 早于用例，不落库）。
 */
public record CreateSupplierRequest(
        @NotBlank(message = "供应商名称不能为空") String name,
        @NotNull(message = "供应商分类不能为空") SupplierCategory category,
        @NotEmpty(message = "服务场景至少选择一项") List<String> serviceScenes,
        @NotBlank(message = "联系人姓名不能为空") String contactName,
        @NotBlank(message = "联系人手机号不能为空")
        @Pattern(regexp = "^1[3-9]\\d{9}$", message = "手机号格式不正确") String contactPhone,
        @NotBlank(message = "联系人邮箱不能为空") @Email(message = "邮箱格式不正确") String contactEmail,
        boolean invite
) {
}
