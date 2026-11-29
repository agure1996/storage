package dev.wordnomad.api.common.api;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

/** The contract uses {@code date-time} (OffsetDateTime in generated code); inside the app we use Instant. */
public final class ApiTimes {

    private ApiTimes() {
    }

    /** {@code Instant} → {@code OffsetDateTime} in UTC, e.g. 2026-10-16T12:00Z. Null stays null. */
    public static OffsetDateTime utc(Instant instant) {
        return instant == null ? null : instant.atOffset(ZoneOffset.UTC);
    }
}
