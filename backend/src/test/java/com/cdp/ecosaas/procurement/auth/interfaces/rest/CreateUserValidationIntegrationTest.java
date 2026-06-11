package com.cdp.ecosaas.procurement.auth.interfaces.rest;

import com.cdp.ecosaas.procurement.IntegrationTest;
import com.cdp.ecosaas.procurement.TestResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * 第二层 —— {@code @Valid} 接线的单一集成 sample。
 * <p>
 * 这一层只验「框架链路」：{@code @Valid} 确实被触发、4xx 走 shared {@code GlobalExceptionHandler} 渲染成仓库统一错误结构、
 * 且校验失败在进入业务前被拦截（不落库）。字段的穷举不在这里——那是单元层 {@code CreateUserRequestTest} 的职责。
 * 因此整个创建端点只需「每条渲染路径一个 sample」，而非每个字段一个集成测试。
 */
@DisplayName("创建用户 @Valid 校验接线（集成层单一 sample）")
class CreateUserValidationIntegrationTest extends IntegrationTest {

    @Test
    @DisplayName("非法请求体应返回 400 + 仓库统一错误结构且不落库")
    void should_return_400_with_repo_error_shape_and_persist_nothing_when_request_invalid() {
        // Given：已登录管理员 + 一个手机号唯一、但姓名为空白的非法请求体
        AuthSession session = loginAsSystemAdmin();
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String phone = "139" + suffix;
        Map<String, Object> invalidBody = new LinkedHashMap<>();
        invalidBody.put("name", "");                              // @NotBlank 违例
        invalidBody.put("phone", phone);
        invalidBody.put("email", "invalid-" + suffix + "@ecosaas.com");
        invalidBody.put("role", "BUYER");

        // When
        TestResponse response = post("/api/admin/users", invalidBody, session);

        // Then：@Valid 接线生效 + 走 shared GlobalExceptionHandler 的统一错误结构
        assertThat(response.statusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(response.<String>value("$.code")).isEqualTo("COMMON.1000");
        assertThat(response.<String>value("$.message")).isEqualTo("BAD_REQUEST");
        assertThat(response.<String>value("$.detail")).contains("name");

        // And：校验在进入 handler 前拦截，未写库（顺带覆盖「4xx 不落库」，省一个独立集成测试）
        TestResponse query = get("/api/admin/users?keyword={keyword}", session, phone);
        assertThat(query.<Integer>value("$.data.totalElements")).isEqualTo(0);
    }
}
