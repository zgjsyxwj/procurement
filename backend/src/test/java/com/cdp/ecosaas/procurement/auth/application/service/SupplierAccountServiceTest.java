package com.cdp.ecosaas.procurement.auth.application.service;

import com.cdp.ecosaas.procurement.IntegrationTest;
import com.cdp.ecosaas.procurement.auth.application.command.CreateSupplierAccountCommand;
import com.cdp.ecosaas.procurement.auth.application.command.SupplierAccountResult;
import com.cdp.ecosaas.procurement.auth.domain.model.SupplierUser;
import com.cdp.ecosaas.procurement.auth.domain.model.UserStatus;
import com.cdp.ecosaas.procurement.auth.domain.port.PasswordEncoderPort;
import com.cdp.ecosaas.procurement.auth.domain.repository.SupplierUserRepository;
import com.cdp.ecosaas.procurement.shared.exception.BusinessException;
import jakarta.annotation.Resource;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Transactional
class SupplierAccountServiceTest extends IntegrationTest {

    @Resource
    private SupplierAccountService supplierAccountService;

    @Resource
    private SupplierUserRepository supplierUserRepository;

    @Resource
    private PasswordEncoderPort passwordEncoderPort;

    @Test
    void should_create_supplier_account_with_hashed_initial_password() {
        // Given
        CreateSupplierAccountCommand cmd =
                new CreateSupplierAccountCommand("张三", "19900000001", "supplier-t008@test.com", 9001L);

        // When
        SupplierAccountResult result = supplierAccountService.createSupplierAccount(cmd);

        // Then
        assertThat(result.userId()).isNotNull();
        assertThat(result.initialPasswordPlain()).isNotBlank();
        SupplierUser saved = supplierUserRepository.findById(result.userId()).orElseThrow();
        assertThat(saved.getPasswordHash()).isNotEqualTo(result.initialPasswordPlain());
        assertThat(passwordEncoderPort.matches(result.initialPasswordPlain(), saved.getPasswordHash())).isTrue();
        assertThat(saved.isFirstLogin()).isTrue();
        assertThat(saved.getPhone()).isEqualTo("19900000001");
    }

    @Test
    void should_reject_reset_initial_password_when_not_first_login() {
        // Given: an account that has already completed its first login
        Long supplierId = 9002L;
        supplierUserRepository.save(SupplierUser.builder()
                .name("李四")
                .phone("19900000002")
                .email("supplier-t010@test.com")
                .passwordHash(passwordEncoderPort.encode("Dummy@1234"))
                .supplierId(supplierId)
                .status(UserStatus.ACTIVE)
                .isFirstLogin(false)
                .failedAttempts(0)
                .build());

        // When / Then
        assertThatThrownBy(() -> supplierAccountService.resetInitialPassword(supplierId))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void should_reject_change_phone_when_conflict() {
        // Given: account A to be changed, and account B already occupying the target phone
        Long supplierIdA = 9003L;
        supplierUserRepository.save(SupplierUser.builder()
                .name("企业A")
                .phone("19900000003")
                .email("supplier-a-t012@test.com")
                .passwordHash(passwordEncoderPort.encode("Dummy@1234"))
                .supplierId(supplierIdA)
                .status(UserStatus.ACTIVE)
                .isFirstLogin(true)
                .failedAttempts(0)
                .build());
        supplierUserRepository.save(SupplierUser.builder()
                .name("企业B")
                .phone("19900000004")
                .email("supplier-b-t012@test.com")
                .passwordHash(passwordEncoderPort.encode("Dummy@1234"))
                .supplierId(9004L)
                .status(UserStatus.ACTIVE)
                .isFirstLogin(true)
                .failedAttempts(0)
                .build());

        // When / Then: changing A's phone to B's already-used phone is rejected
        assertThatThrownBy(() -> supplierAccountService.changeSupplierPhone(supplierIdA, "19900000004"))
                .isInstanceOf(BusinessException.class);
    }
}
