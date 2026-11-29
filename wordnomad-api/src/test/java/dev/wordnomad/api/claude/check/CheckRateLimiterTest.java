package dev.wordnomad.api.claude.check;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class CheckRateLimiterTest {

    /** A clock the test moves by hand. */
    static final class MovableClock extends Clock {
        Instant now = Instant.parse("2026-11-28T18:00:00Z");

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    @Test
    void allowsTwentyAMinuteThenRefusesUntilTheMinuteHasPassed() {
        MovableClock clock = new MovableClock();
        CheckRateLimiter limiter = new CheckRateLimiter(clock);

        for (int i = 0; i < CheckRateLimiter.PER_MINUTE; i++) {
            limiter.acquire();
        }
        assertThatThrownBy(limiter::acquire).isInstanceOf(TooManyChecksException.class);

        clock.now = clock.now.plus(Duration.ofSeconds(59));
        assertThatThrownBy(limiter::acquire).isInstanceOf(TooManyChecksException.class);

        clock.now = clock.now.plus(Duration.ofSeconds(1));
        assertThatCode(limiter::acquire).doesNotThrowAnyException();
    }
}
