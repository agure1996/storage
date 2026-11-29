package dev.wordnomad.api.content.api;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** The ETag filter only touches content URLs. */
class ContentEtagFilterTest {

    @Test
    void matchesOnlyContentUrls() {
        assertThat(ContentEtagFilter.isContent("/api/pairs/en-GB/nl-NL/content/word-bank")).isTrue();
        assertThat(ContentEtagFilter.isContent("/api/pairs/en-GB/nl-NL/words")).isFalse();
        assertThat(ContentEtagFilter.isContent("/api/pairs/en-GB/nl-NL/content/word-bank/extra")).isFalse();
        assertThat(ContentEtagFilter.isContent(null)).isFalse();
    }
}
