package com.cdp.ecosaas.procurement.supplier.interfaces.rest;

import com.cdp.ecosaas.procurement.shared.response.ApiResponse;
import com.cdp.ecosaas.procurement.shared.util.SecurityUtils;
import com.cdp.ecosaas.procurement.supplier.application.command.CreateSupplierCommand;
import com.cdp.ecosaas.procurement.supplier.application.usecase.CreateSupplierUseCase;
import com.cdp.ecosaas.procurement.supplier.interfaces.dto.CreateSupplierRequest;
import com.cdp.ecosaas.procurement.supplier.interfaces.dto.SupplierCreatedResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 供应商管理 Controller（内部端：采购员 / 采购经理）。
 * <p>
 * 路径授权由 SecurityConfig 统一控制；响应按 {@link ApiResponse} 包装。控制器随各用例增量追加端点。
 */
@RestController
@RequestMapping("/api/suppliers")
@RequiredArgsConstructor
public class SupplierController {

    private final CreateSupplierUseCase createSupplierUseCase;

    /**
     * 创建供应商（仅保存 / 保存并邀请）〔FR-001~005〕。非天然幂等，需 {@code Idempotency-Key} 头。
     */
    @PostMapping
    ResponseEntity<ApiResponse<SupplierCreatedResponse>> createSupplier(
            @Valid @RequestBody CreateSupplierRequest request,
            @RequestHeader("Idempotency-Key") String idempotencyKey) {
        CreateSupplierCommand cmd = new CreateSupplierCommand(
                request.name(), request.category(), request.serviceScenes(),
                request.contactName(), request.contactPhone(), request.contactEmail(), request.invite());
        Long supplierId = createSupplierUseCase.execute(cmd, SecurityUtils.getCurrentUserId(), idempotencyKey);
        return ResponseEntity.ok(ApiResponse.success(new SupplierCreatedResponse(supplierId, "供应商创建成功")));
    }
}
