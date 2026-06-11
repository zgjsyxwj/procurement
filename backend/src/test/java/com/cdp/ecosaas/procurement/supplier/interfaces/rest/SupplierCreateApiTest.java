package com.cdp.ecosaas.procurement.supplier.interfaces.rest;

import com.cdp.ecosaas.procurement.IntegrationTest;
import com.cdp.ecosaas.procurement.supplier.infrastructure.persistence.repository.SupplierJpaDao;
import jakarta.annotation.Resource;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * 创建供应商 HTTP 端到端测试（内部端 POST /api/suppliers）。
 */
class SupplierCreateApiTest extends IntegrationTest {

    @Resource
    private SupplierJpaDao supplierJpaDao;

    @Test
    void should_return_400_and_persist_nothing_when_service_scene_missing() {
        // Given：采购员会话 + 缺服务场景的请求体
        AuthSession buyer = loginAsBuyer();
        long before = supplierJpaDao.count();
        Map<String, Object> invalidBody = Map.of(
                "name", "缺场景供应商有限公司",
                "category", "DOMESTIC",
                "contactName", "联系人",
                "contactPhone", "13700000034",
                "contactEmail", "t034@test.com",
                "invite", false);

        // When
        ResponseEntity<String> response = postCreate(buyer, invalidBody, "create-supplier-t034");

        // Then：4xx 且未落库
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(supplierJpaDao.count()).as("校验失败不应落库").isEqualTo(before);
    }

    @Test
    void should_reject_anonymous_request() {
        // Given：完整合法请求体，但无任何登录会话
        Map<String, Object> body = Map.of(
                "name", "匿名测试供应商有限公司",
                "category", "DOMESTIC",
                "serviceScenes", List.of("SaaS 类"),
                "contactName", "联系人",
                "contactPhone", "13700000035",
                "contactEmail", "t035@test.com",
                "invite", false);

        // When：匿名 POST
        ResponseEntity<String> response = postCreate(null, body, "create-supplier-t035");

        // Then：被拒绝（未认证）〔FR-038〕——本项目无 401 入口点，未认证统一 403，与 auth 既有口径一致
        assertThat(response.getStatusCode().value())
                .as("匿名访问内部端应被拒绝")
                .isIn(HttpStatus.UNAUTHORIZED.value(), HttpStatus.FORBIDDEN.value());
    }

    private AuthSession loginAsBuyer() {
        return authSession(postWithoutAuthorization("/api/internal/auth/login",
                Map.of("phone", "13800000002", "password", "Pass@1234")));
    }

    private ResponseEntity<String> postCreate(AuthSession session, Object body, String idempotencyKey) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (session != null) {
            headers.add(HttpHeaders.COOKIE, session.cookieHeader());
            headers.add(cookieProperties.csrfHeaderName(), session.csrfToken());
        }
        if (idempotencyKey != null) {
            headers.add("Idempotency-Key", idempotencyKey);
        }
        return testRestTemplate.exchange("/api/suppliers", HttpMethod.POST,
                new HttpEntity<>(body, headers), String.class);
    }
}
