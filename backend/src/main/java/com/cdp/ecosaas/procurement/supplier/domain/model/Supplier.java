package com.cdp.ecosaas.procurement.supplier.domain.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 供应商主数据聚合根（纯领域模型，无 JPA / Spring 依赖）。
 * <p>
 * 跟随仓库既有风格用 Lombok 可变类（MapStruct {@code updateEntity} 保乐观锁流程依赖）〔plan §Complexity Tracking〕。
 * 状态机行为（markInvited / advanceToPendingInfo / submitAdmission / approveAdmission / rejectAdmission /
 * activateManually / rename）随各 User Story 增量长出。
 */
@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class Supplier {

    private Long id;
    private String supplierCode;
    private String name;
    private SupplierCategory category;
    private SupplierStatus status;
    private List<String> serviceScenes;
    private InviteStatus inviteStatus;
    private LocalDateTime lastInvitedAt;

    /**
     * 创建供应商：按「仅保存 / 保存并邀请」决定初始状态与邀请状态〔FR-001/002〕。
     */
    public static Supplier create(String name, SupplierCategory category, List<String> serviceScenes, boolean invite) {
        return Supplier.builder()
                .name(name)
                .category(category)
                .serviceScenes(serviceScenes)
                .status(invite ? SupplierStatus.PENDING_ENTRY : SupplierStatus.CREATED)
                .inviteStatus(invite ? InviteStatus.SENT : InviteStatus.NOT_SENT)
                .build();
    }

    /**
     * 绑定由序列发号生成的供应商编码（创建落库前赋值）〔Q35〕。
     */
    public void assignCode(String supplierCode) {
        this.supplierCode = supplierCode;
    }
}
