package dev.wordnomad.api.claude;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;

/**
 * At most {@code perMinute} calls in any 60 seconds. In memory, for the whole server (one learner, one server), so it
 * starts empty after a restart; the monthly budget is the cap that survives restarts.
 */
public final class SlidingWindowLimiter {

    private static final Duration WINDOW = Duration.ofMinutes(1);

    private final Clock clock;
    private final int perMinute;
    private final Deque<Instant> recent = new ArrayDeque<>();

    public SlidingWindowLimiter(Clock clock, int perMinute) {
        this.clock = clock;
        this.perMinute = perMinute;
    }

    public int perMinute() {
        return perMinute;
    }

    /** Counts one call and returns true, or returns false (and counts nothing) when the last minute is full. */
    public synchronized boolean tryAcquire() {
        Instant now = clock.instant();
        while (!recent.isEmpty() && !recent.peekFirst().isAfter(now.minus(WINDOW))) {
            recent.pollFirst();
        }
        if (recent.size() >= perMinute) {
            return false;
        }
        recent.addLast(now);
        return true;
    }
}
