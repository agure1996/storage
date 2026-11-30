package dev.wordnomad.api.common.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

/**
 * Services ask for a {@link Clock} instead of calling {@code Instant.now()} directly,
 * so tests can freeze time and check score decay exactly.
 */
@Configuration
public class ClockConfig {

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}
