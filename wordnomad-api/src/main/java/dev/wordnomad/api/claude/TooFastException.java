package dev.wordnomad.api.claude;

import dev.wordnomad.api.common.error.ApiException;
import org.springframework.http.HttpStatus;

import java.util.Map;

/** More Claude calls in the last minute than allowed. Becomes HTTP 429 with reason {@code tooFast}. */
public class TooFastException extends ApiException {

    public TooFastException(String what, int perMinute) {
        super(HttpStatus.TOO_MANY_REQUESTS, "At most " + perMinute + " " + what + " a minute. Wait a moment and try again.");
    }

    @Override
    public Map<String, Object> details() {
        return Map.of("reason", "tooFast");
    }
}
