package com.cdp.ecosaas.procurement.supplier.domain.model;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ContactInfoTest {

    static Stream<Arguments> contactInfoCases() {
        return Stream.of(
                Arguments.of("非法手机", "12345", "ok@test.com", false),
                Arguments.of("非法邮箱", "13800138000", "not-an-email", false),
                Arguments.of("合法", "13800138000", "ok@test.com", true)
        );
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("contactInfoCases")
    void should_reject_invalid_phone_or_email_format(String scenario, String phone, String email, boolean valid) {
        if (valid) {
            // When / Then
            assertThatCode(() -> ContactInfo.of(phone, email)).doesNotThrowAnyException();
        } else {
            // When / Then
            assertThatThrownBy(() -> ContactInfo.of(phone, email)).isInstanceOf(IllegalArgumentException.class);
        }
    }
}
