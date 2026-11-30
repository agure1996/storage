package dev.wordnomad.api.claude.check;

import dev.wordnomad.api.common.error.ApiException;
import org.springframework.http.HttpStatus;

import java.util.Map;

/**
 * Claude answered, but not in the shape asked for (reason {@code garbled}), or ran out of room and was cut off
 * (reason {@code cutOff}). Becomes HTTP 502. The call is still billed and recorded; it is not retried, since asking
 * again usually gets the same answer and is billed again.
 */
public class UnreadableCheckException extends ApiException {

    private final boolean cutOff;

    UnreadableCheckException(boolean cutOff) {
        super(HttpStatus.BAD_GATEWAY, cutOff
                ? "Claude's answer was cut off, so it couldn't be read."
                : "Claude's answer wasn't in the expected shape, so it couldn't be read.");
        this.cutOff = cutOff;
    }

    public boolean cutOff() {
        return cutOff;
    }

    @Override
    public Map<String, Object> details() {
        return Map.of("reason", cutOff ? "cutOff" : "garbled");
    }
}
