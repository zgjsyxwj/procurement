package com.cdp.ecosaas.procurement.auth.domain.event;

/**
 * 供应商登录成功领域事件〔Q19/R6〕。
 * <p>
 * auth 在供应商角色<strong>每次</strong>登录成功后<strong>无条件</strong>发布（不感知 supplier 主状态，
 * 不依赖 isFirstLogin），供 supplier 模块以 {@code @TransactionalEventListener(AFTER_COMMIT)} + CAS 幂等推进首登状态；
 * 事件丢失由下次登录重放自然恢复。
 *
 * @param supplierId 关联供应商企业ID
 * @param userId     供应商用户ID
 */
public record SupplierLoginSucceededEvent(Long supplierId, Long userId) {
}
