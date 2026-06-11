package com.cdp.ecosaas.procurement.supplier.domain.model;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class SupplierCodeTest {

    @ParameterizedTest
    @CsvSource({
            "1780001, VD1780001",
            "1781001, VD1781001",
            "10000001, VD10000001"
    })
    void should_format_supplier_code_as_vd_pattern(long seq, String expected) {
        // Given / When
        SupplierCode code = SupplierCode.of(seq);

        // Then
        assertThat(code.value()).isEqualTo(expected);
    }
}
