package com.cdp.ecosaas.procurement.shared.response;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * 统一接口响应包装（backend_spec §5.3）。
 * <p>
 * 所有成功的 REST 响应必须使用此结构包装：
 * <pre>
 * {
 *   "code": "SUCCESS",
 *   "message": "success",
 *   "data": { ... }
 * }
 * </pre>
 * 错误响应由 {@link com.cdp.ecosaas.procurement.shared.exception.GlobalExceptionHandler} 按 §5.4
 * 输出 {@code { code, message, detail, timestamp }} 结构。
 *
 * @param <T> data 字段的负载类型；无负载时使用 {@link Void}
 */
@Schema(description = "统一接口响应包装")
public record ApiResponse<T>(
        @Schema(description = "业务码：SUCCESS 表示成功，错误时为结构化错误码（参见 §5.4）", example = "SUCCESS")
        String code,
        @Schema(description = "可读消息（成功固定为 success，错误时为 messageCode）", example = "success")
        String message,
        @Schema(description = "业务负载，错误响应中省略")
        T data
) {

    /** 成功响应固定 code。 */
    public static final String CODE_SUCCESS = "SUCCESS";

    /** 成功响应固定 message。 */
    public static final String MESSAGE_SUCCESS = "success";

    /**
     * 构造带负载的成功响应。
     *
     * @param data 业务负载，可为 {@code null}
     * @return 包装后的成功响应
     */
    public static <T> ApiResponse<T> success(T data) {
        return new ApiResponse<>(CODE_SUCCESS, MESSAGE_SUCCESS, data);
    }

    /**
     * 构造无负载的成功响应（{@code data} 为 null）。
     */
    public static ApiResponse<Void> success() {
        return new ApiResponse<>(CODE_SUCCESS, MESSAGE_SUCCESS, null);
    }
}
