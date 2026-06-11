package com.cdp.ecosaas.procurement.supplier.infrastructure.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * 供应商模块邮件配置。
 * <p>
 * 配置前缀 {@code supplier.mail}。SMTP 主机/端口/凭据复用 Spring Boot 标准 {@code spring.mail.*}
 * （由 {@code JavaMailSender} 自动装配，凭据走 Secret/Apollo，禁明文落库/日志〔Q36/R23〕），
 * 本类只承载发件人与发送开关。
 *
 * @param from    发件人邮箱地址
 * @param enabled 邮件实际发送开关；false 时 {@code SmtpEmailAdapter} 仅记录日志
 */
@Validated
@ConfigurationProperties(prefix = "supplier.mail")
public record SupplierMailProperties(
        @NotBlank String from,
        boolean enabled
) {
}
