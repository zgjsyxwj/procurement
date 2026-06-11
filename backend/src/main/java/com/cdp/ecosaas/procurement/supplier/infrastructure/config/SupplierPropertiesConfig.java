package com.cdp.ecosaas.procurement.supplier.infrastructure.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * 集中启用供应商模块的 {@code @ConfigurationProperties}（仿 auth 的 AuthPropertiesConfig 模式）。
 * 对象存储配置（SupplierStorageProperties）随文件能力（T071）再加入。
 */
@Configuration
@EnableConfigurationProperties({
        SupplierMailProperties.class,
        SupplierPortalProperties.class
})
public class SupplierPropertiesConfig {
}
