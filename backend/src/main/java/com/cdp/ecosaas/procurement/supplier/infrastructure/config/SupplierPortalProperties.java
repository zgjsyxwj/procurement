package com.cdp.ecosaas.procurement.supplier.infrastructure.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * 供应商门户配置。
 * <p>
 * 配置前缀 {@code supplier.portal}。
 *
 * @param loginUrl 供应商端登录地址，写入入驻邀请邮件〔FR-007〕
 */
@Validated
@ConfigurationProperties(prefix = "supplier.portal")
public record SupplierPortalProperties(
        @NotBlank String loginUrl
) {
}
