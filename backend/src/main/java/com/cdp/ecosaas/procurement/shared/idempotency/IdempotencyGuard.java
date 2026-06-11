package com.cdp.ecosaas.procurement.shared.idempotency;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.io.UncheckedIOException;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.function.Supplier;

/**
 * 幂等守卫（shared）：同一 idempotency-key 重复调用时重放首次响应，不重复执行业务动作。
 * <p>
 * 〔Q27/FR-026〕本切片仅「创建供应商」接入；其余写接口靠状态 CAS / 部分唯一索引天然幂等。
 * 在调用方事务内执行，action 失败则记录随之回滚（不缓存失败结果）。
 */
@Component
@RequiredArgsConstructor
public class IdempotencyGuard {

    private static final int RECORD_TTL_HOURS = 24;

    private final IdempotencyRecordRepository repository;
    private final ObjectMapper objectMapper;

    /**
     * 在幂等保护下执行 {@code action}：首次执行并缓存响应；同 key 重复调用返回首次缓存响应。
     *
     * @param key          幂等键
     * @param requestHash  请求指纹
     * @param responseType 响应类型（重放时反序列化用）
     * @param action       业务动作
     */
    public <T> T execute(String key, String requestHash, Class<T> responseType, Supplier<T> action) {
        Optional<IdempotencyRecord> existing = repository.findByIdemKey(key);
        if (existing.isPresent()) {
            return deserialize(existing.get().getResponseJson(), responseType);
        }
        T result = action.get();
        LocalDateTime now = LocalDateTime.now();
        repository.save(IdempotencyRecord.builder()
                .idemKey(key)
                .requestHash(requestHash)
                .responseJson(serialize(result))
                .expiresAt(now.plusHours(RECORD_TTL_HOURS))
                .createdAt(now)
                .build());
        return result;
    }

    private String serialize(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new UncheckedIOException("幂等响应序列化失败", e);
        }
    }

    private <T> T deserialize(String json, Class<T> responseType) {
        try {
            return objectMapper.readValue(json, responseType);
        } catch (JsonProcessingException e) {
            throw new UncheckedIOException("幂等响应反序列化失败", e);
        }
    }
}
