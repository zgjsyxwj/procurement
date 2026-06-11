package com.cdp.ecosaas.procurement.supplier.application.usecase;

import com.cdp.ecosaas.procurement.IntegrationTest;
import com.cdp.ecosaas.procurement.auth.domain.model.SupplierUser;
import com.cdp.ecosaas.procurement.auth.domain.model.UserStatus;
import com.cdp.ecosaas.procurement.auth.domain.port.PasswordEncoderPort;
import com.cdp.ecosaas.procurement.auth.domain.repository.SupplierUserRepository;
import com.cdp.ecosaas.procurement.shared.exception.BusinessException;
import com.cdp.ecosaas.procurement.supplier.application.command.CreateSupplierCommand;
import com.cdp.ecosaas.procurement.supplier.domain.model.InviteStatus;
import com.cdp.ecosaas.procurement.supplier.domain.model.Supplier;
import com.cdp.ecosaas.procurement.supplier.domain.model.SupplierCategory;
import com.cdp.ecosaas.procurement.supplier.domain.model.SupplierStatus;
import com.cdp.ecosaas.procurement.supplier.domain.repository.SupplierRepository;
import com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.repository.SupplierBuyerRelationJpaDao;
import com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.repository.SupplierContactJpaDao;
import jakarta.annotation.Resource;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

@Transactional
class CreateSupplierUseCaseTest extends IntegrationTest {

    @Resource
    private CreateSupplierUseCase createSupplierUseCase;

    @Resource
    private SupplierRepository supplierRepository;

    @Resource
    private SupplierContactJpaDao contactJpaDao;

    @Resource
    private SupplierBuyerRelationJpaDao relationJpaDao;

    @Resource
    private SupplierUserRepository supplierUserRepository;

    @Resource
    private PasswordEncoderPort passwordEncoderPort;

    @Test
    void should_orchestrate_create_supplier_with_account_and_relation() {
        // Given
        Long operatorId = 1001L;
        CreateSupplierCommand cmd = new CreateSupplierCommand(
                "测试供应商有限公司",
                SupplierCategory.DOMESTIC,
                List.of("SaaS 类"),
                "王采购",
                "13700000001",
                "supplier-t025@test.com",
                false);

        // When
        Long supplierId = createSupplierUseCase.execute(cmd, operatorId, "create-supplier-t025");

        // Then：返回新建供应商 id
        assertThat(supplierId).as("应返回新建供应商 id").isNotNull();

        // 供应商主数据落库（仅保存→CREATED / 未发送）
        Supplier supplier = supplierRepository.findById(supplierId).orElseThrow();
        assertThat(supplier.getName()).isEqualTo("测试供应商有限公司");
        assertThat(supplier.getStatus()).isEqualTo(SupplierStatus.CREATED);
        assertThat(supplier.getInviteStatus()).isEqualTo(InviteStatus.NOT_SENT);
        assertThat(supplier.getSupplierCode()).startsWith("VD");

        // 主要联系人落库（is_primary=true）
        assertThat(contactJpaDao.findAll())
                .filteredOn(c -> supplierId.equals(c.getSupplierId()))
                .singleElement()
                .satisfies(c -> {
                    assertThat(c.getName()).isEqualTo("王采购");
                    assertThat(c.getPhone()).isEqualTo("13700000001");
                    assertThat(c.isPrimary()).isTrue();
                });

        // 采购员-供应商管理关系落库
        assertThat(relationJpaDao.findAll())
                .filteredOn(r -> supplierId.equals(r.getSupplierId()))
                .singleElement()
                .satisfies(r -> assertThat(r.getBuyerId()).isEqualTo(operatorId));

        // 供应商登录账号开通（绑定 supplierId、手机号一致）
        assertThat(supplierUserRepository.findBySupplierId(supplierId))
                .as("应创建供应商登录账号")
                .isPresent()
                .hasValueSatisfying(u -> assertThat(u.getPhone()).isEqualTo("13700000001"));
    }

    @Test
    void should_reject_create_when_phone_conflict() {
        // Given：一个已占用目标手机号的供应商账号
        String conflictPhone = "13700000099";
        supplierUserRepository.save(SupplierUser.builder()
                .name("已存在联系人")
                .phone(conflictPhone)
                .email("existing-t027@test.com")
                .passwordHash(passwordEncoderPort.encode("Dummy@1234"))
                .supplierId(9101L)
                .status(UserStatus.ACTIVE)
                .isFirstLogin(true)
                .failedAttempts(0)
                .build());

        CreateSupplierCommand cmd = new CreateSupplierCommand(
                "冲突供应商有限公司",
                SupplierCategory.DOMESTIC,
                List.of("SaaS 类"),
                "新联系人",
                conflictPhone,
                "new-t027@test.com",
                false);

        // When
        Throwable thrown = catchThrowable(
                () -> createSupplierUseCase.execute(cmd, 1001L, "create-supplier-t027"));

        // Then：翻译为 SUPPLIER 错误码，且保留原始 auth 冲突异常链
        assertThat(thrown).isInstanceOf(BusinessException.class);
        assertThat(((BusinessException) thrown).getErrorCode())
                .as("手机号冲突应翻译为 SUPPLIER 错误码").startsWith("SUPPLIER.");
        assertThat(thrown).as("应保留原始 auth 冲突异常链").hasCauseInstanceOf(BusinessException.class);
    }

    @Test
    void should_return_cached_response_when_idempotency_key_repeated() {
        // Given
        String idemKey = "create-supplier-t029-idem";
        CreateSupplierCommand cmd = new CreateSupplierCommand(
                "幂等供应商有限公司",
                SupplierCategory.DOMESTIC,
                List.of("SaaS 类"),
                "幂等联系人",
                "13700000029",
                "supplier-t029@test.com",
                false);

        // When：同一幂等键调用两次
        Long first = createSupplierUseCase.execute(cmd, 1001L, idemKey);
        Long second = createSupplierUseCase.execute(cmd, 1001L, idemKey);

        // Then：第二次重放首次缓存结果，不重复执行创建
        assertThat(second).as("重复幂等键应返回首次结果").isEqualTo(first);
    }
}
