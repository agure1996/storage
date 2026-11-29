package dev.wordnomad.api.common.config;

import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Configuration;

/**
 * Turns on Spring's cache annotations ({@code @Cacheable}). With no cache library added, Spring Boot uses a
 * simple in-memory map per cache, which is all one server with read-only content needs.
 * Swapping in Caffeine or Redis later is a dependency plus {@code spring.cache.type}, not a code change.
 */
@Configuration
@EnableCaching
public class CacheConfig {
}
