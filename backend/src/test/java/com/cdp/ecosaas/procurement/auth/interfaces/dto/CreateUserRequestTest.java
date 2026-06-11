package com.cdp.ecosaas.procurement.auth.interfaces.dto;

import com.cdp.ecosaas.procurement.TestValidator;
import jakarta.validation.ConstraintViolation;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import java.util.Set;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * 第一层 —— 字段校验单元测试（jakarta Validator，无 Spring）。
 * <p>
 * 穷举每个字段的每条约束边界都在这一层完成：微秒级、不启动容器、加 case 只是表里加一行。
 * 集成层只保留一个「接线 sample」（见 {@code CreateUserValidationIntegrationTest}），不在那里穷举字段。
 */
@DisplayName("CreateUserRequest 字段校验（jakarta Validator 单元层）")
class CreateUserRequestTest {

    // —— 合法基线：每个 withXxx 只翻转一个字段，向量表只显示「变异点」 ——
    private static final String VALID_NAME = "张三";
    private static final String VALID_PHONE = "13800000000";
    private static final String VALID_EMAIL = "zhangsan@ecosaas.com";
    private static final String VALID_ROLE = "BUYER";

    private static CreateUserRequest valid() {
        return new CreateUserRequest(VALID_NAME, VALID_PHONE, VALID_EMAIL, VALID_ROLE);
    }

    private static CreateUserRequest withName(String name) {
        return new CreateUserRequest(name, VALID_PHONE, VALID_EMAIL, VALID_ROLE);
    }

    private static CreateUserRequest withEmail(String email) {
        return new CreateUserRequest(VALID_NAME, VALID_PHONE, email, VALID_ROLE);
    }

    private static CreateUserRequest withRole(String role) {
        return new CreateUserRequest(VALID_NAME, VALID_PHONE, VALID_EMAIL, role);
    }

    private static CreateUserRequest withPhone(String phone) {
        return new CreateUserRequest(VALID_NAME, phone, VALID_EMAIL, VALID_ROLE);
    }

    static Stream<Arguments> invalidRequests() {
        return Stream.of(
                Arguments.of("姓名为空字符串", withName(""), "name"),
                Arguments.of("姓名为纯空白", withName("   "), "name"),
                Arguments.of("姓名为 null", withName(null), "name"),
                Arguments.of("邮箱为空字符串", withEmail(""), "email"),
                Arguments.of("邮箱为 null", withEmail(null), "email"),
                Arguments.of("邮箱格式非法", withEmail("not-an-email"), "email"),
                Arguments.of("角色为空字符串", withRole(""), "role"),
                Arguments.of("角色为 null", withRole(null), "role")
        );
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("invalidRequests")
    @DisplayName("必填字段非法时应在对应字段产生校验违例")
    void should_report_violation_on_field_when_required_field_invalid(
            String scenario, CreateUserRequest request, String expectedField) {
        // When
        Set<ConstraintViolation<CreateUserRequest>> violations = TestValidator.validate(request);

        // Then
        assertThat(violations)
                .anyMatch(violation -> violation.getPropertyPath().toString().equals(expectedField));
    }

    @Test
    @DisplayName("全部字段合法时无任何违例")
    void should_pass_when_all_fields_are_valid() {
        // When
        Set<ConstraintViolation<CreateUserRequest>> violations = TestValidator.validate(valid());

        // Then
        assertThat(violations).isEmpty();
    }

    @Test
    @DisplayName("phone 无约束：为 null 时不产生违例（SSO 用户可空）")
    void should_pass_when_phone_is_null_because_phone_is_optional() {
        // When
        Set<ConstraintViolation<CreateUserRequest>> violations = TestValidator.validate(withPhone(null));

        // Then
        assertThat(violations).isEmpty();
    }
}
