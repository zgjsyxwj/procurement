package com.cdp.ecosaas.procurement.supplier.domain.port;

/**
 * 供应商邮件投递失败信号（领域端口契约异常）。
 * <p>
 * 由 {@link SupplierEmailPort} 实现在真实投递失败时抛出，调用方（dispatch 用例）据此回写 FAILED 状态、
 * 不阻塞主业务事务（邀请类靠手动重发兜底）〔Q25〕。保留原始异常链〔宪法 §3.1〕。
 */
public class SupplierMailException extends RuntimeException {

    public SupplierMailException(String message, Throwable cause) {
        super(message, cause);
    }
}
