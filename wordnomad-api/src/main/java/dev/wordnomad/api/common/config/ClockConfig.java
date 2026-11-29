package dev.wordnomad.api.common.config;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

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
