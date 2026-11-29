package dev.wordnomad.api.claude.check;

import dev.wordnomad.api.claude.TooFastException;

/** More checks in the last minute than {@link CheckRateLimiter} allows. Becomes HTTP 429 with reason {@code tooFast}. */
public class TooManyChecksException extends TooFastException {

    TooManyChecksException(int perMinute) {
        super("checks", perMinute);
    }
}
