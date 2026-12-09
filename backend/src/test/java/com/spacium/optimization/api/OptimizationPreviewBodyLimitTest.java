package com.spacium.optimization.api;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.MockHttpInputMessage;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.*;

class OptimizationPreviewBodyLimitTest {
    @Test
    void preservesBodyAtTheLimitWithoutContentLength() throws Exception {
        var bytes = new byte[OptimizationPreviewBodyLimit.MAX_BYTES];
        bytes[0] = '{';
        bytes[bytes.length - 1] = '}';
        var input = new MockHttpInputMessage(bytes);
        var limit = new OptimizationPreviewBodyLimit();

        assertThat(input.getHeaders().getContentLength()).isEqualTo(-1);
        assertThat(limit.beforeBodyRead(input,null,null,null).getBody().readAllBytes()).isEqualTo(bytes);
    }

    @Test
    void rejectsAnActualBodyBeyondTheLimitWithoutContentLength() {
        var input = new MockHttpInputMessage(new byte[OptimizationPreviewBodyLimit.MAX_BYTES + 1]);
        var limit = new OptimizationPreviewBodyLimit();

        assertThat(input.getHeaders().getContentLength()).isEqualTo(-1);
        assertThatThrownBy(() -> limit.beforeBodyRead(input,null,null,null))
            .isInstanceOfSatisfying(ResponseStatusException.class,
                error -> assertThat(error.getStatusCode()).isEqualTo(HttpStatus.PAYLOAD_TOO_LARGE));
    }
}
