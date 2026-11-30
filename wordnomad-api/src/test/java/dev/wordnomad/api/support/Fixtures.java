package dev.wordnomad.api.support;

import dev.wordnomad.api.language.LanguagePair;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

/** Shared test helpers: a fixed "now" so time-based rules give exact numbers. */
public final class Fixtures {

    public static final Instant NOW = Instant.parse("2026-10-16T12:00:00Z");

    /** The pair the tests use: Dutch learned from English. */
    public static final LanguagePair PAIR = LanguagePair.of("en-GB", "nl-NL");

    /** URL prefix for {@link #PAIR}. */
    public static final String PAIR_URL = "/api/pairs/en-GB/nl-NL";

    private Fixtures() {
    }

    public static Clock fixedClock() {
        return Clock.fixed(NOW, ZoneOffset.UTC);
    }

    public static Instant daysAgo(double days) {
        return NOW.minusSeconds(Math.round(days * 86_400));
    }
}
