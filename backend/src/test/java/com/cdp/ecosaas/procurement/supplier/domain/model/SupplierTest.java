package com.cdp.ecosaas.procurement.supplier.domain.model;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SupplierTest {

    @ParameterizedTest
    @CsvSource({
            "false, CREATED",
            "true, PENDING_ENTRY"
    })
    void should_create_supplier_with_status_by_invite_choice(boolean invite, SupplierStatus expectedStatus) {
        // Given / When
        Supplier supplier = Supplier.create("测试供应商", SupplierCategory.DOMESTIC, List.of("IT类"), invite);

        // Then
        assertThat(supplier.getStatus()).isEqualTo(expectedStatus);
    }
}
