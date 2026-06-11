package com.cdp.ecosaas.procurement.shared.idempotency;

import com.cdp.ecosaas.procurement.IntegrationTest;
import jakarta.annotation.Resource;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.annotation.Transactional;

import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Supplier;

import static org.assertj.core.api.Assertions.assertThat;

@Transactional
class IdempotencyGuardTest extends IntegrationTest {

    @Resource
    private IdempotencyGuard idempotencyGuard;

    @Test
    void should_replay_first_response_when_same_idem_key_repeated() {
        // Given
        AtomicInteger actionRuns = new AtomicInteger(0);
        Supplier<String> action = () -> "response-" + actionRuns.incrementAndGet();

        // When
        String first = idempotencyGuard.execute("idem-key-1", "hash-1", String.class, action);
        String second = idempotencyGuard.execute("idem-key-1", "hash-1", String.class, action);

        // Then
        assertThat(first).isEqualTo("response-1");
        assertThat(second).isEqualTo("response-1");
        assertThat(actionRuns.get()).isEqualTo(1);
    }
}
