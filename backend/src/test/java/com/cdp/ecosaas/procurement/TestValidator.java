package com.cdp.ecosaas.procurement;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;

import java.util.Set;

/**
 * 测试共用的 jakarta {@link Validator}。
 * <p>
 * 用于在「单元层」直接校验请求 DTO 上的 Bean Validation 注解（{@code @NotBlank} / {@code @Email} 等），
 * 无需启动 Spring 容器即可穷举各字段边界。注意：直接使用 jakarta {@code Validator} 属于纯 jakarta API，
 * 不是 Spring Test Slice（{@code @WebMvcTest} / {@code @DataJpaTest} 之类），不违反「集成测试走真实 HTTP 栈」约定。
 * <p>
 * {@code ValidatorFactory} 不显式 {@code close()}：测试 JVM 短期存活，进程结束自动释放。
 */
public final class TestValidator {

    private static final Validator INSTANCE =
            Validation.buildDefaultValidatorFactory().getValidator();

    private TestValidator() {
    }

    public static <T> Set<ConstraintViolation<T>> validate(T target) {
        return INSTANCE.validate(target);
    }
}
