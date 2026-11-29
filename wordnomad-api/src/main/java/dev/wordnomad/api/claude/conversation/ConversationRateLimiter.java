package dev.wordnomad.api.claude.conversation;

import dev.wordnomad.api.claude.SlidingWindowLimiter;
import dev.wordnomad.api.claude.TooFastException;
import java.time.Clock;
import org.springframework.stereotype.Component;

/**
 * At most {@link #PER_MINUTE} Gesprek calls (markings and reviews) a minute: far more than a person chatting needs,
 * far fewer than a loop or a script would make. 429 with reason {@code tooFast}.
 */
@Component
public class ConversationRateLimiter {

    static final int PER_MINUTE = 30;

    private final SlidingWindowLimiter limiter;

    public ConversationRateLimiter(Clock clock) {
        this.limiter = new SlidingWindowLimiter(clock, PER_MINUTE);
    }

    public void acquire() {
        if (!limiter.tryAcquire()) {
            throw new TooFastException("Gesprek calls", PER_MINUTE);
        }
    }
}
