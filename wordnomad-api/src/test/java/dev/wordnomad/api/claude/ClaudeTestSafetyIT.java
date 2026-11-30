package dev.wordnomad.api.claude;

import dev.wordnomad.api.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * A tripwire: fails the build if someone changes the test settings so that tests could reach the real,
 * paid Claude API. Tests that need Claude use WireMock (see {@link ClaudeProxyIT}).
 */
@IntegrationTest
class ClaudeTestSafetyIT {

    @Autowired
    ClaudeProperties properties;

    @Test
    void testsNeverPointAtTheRealClaudeApi() {
        assertThat(properties.baseUrl()).doesNotContain("anthropic.com");
    }

    @Test
    void testsHaveNoRealApiKey() {
        assertThat(properties.hasApiKey()).as("the test profile must not pick up ANTHROPIC_API_KEY").isFalse();
    }
}
