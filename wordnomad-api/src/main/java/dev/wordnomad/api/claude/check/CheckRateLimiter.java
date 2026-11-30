package dev.wordnomad.api.claude.check;

import dev.wordnomad.api.claude.SlidingWindowLimiter;
import org.springframework.stereotype.Component;

import java.time.Clock;

/**
 * At most {@link #PER_MINUTE} checks in any 60 seconds, for the whole server. A person checking sentences never gets
 * near it; a stuck key, a loop in the page or a script hammering the endpoint does. The monthly budget still caps
 * the money; this caps how fast it can be spent.
 */
@Component
public class CheckRateLimiter {

    static final int PER_MINUTE = 20;

    private final SlidingWindowLimiter limiter;

    public CheckRateLimiter(Clock clock) {
        this.limiter = new SlidingWindowLimiter(clock, PER_MINUTE);
    }

    /** Counts one check, or refuses it. */
    public void acquire() {
        if (!limiter.tryAcquire()) {
            throw new TooManyChecksException(PER_MINUTE);
        }
    }
}
