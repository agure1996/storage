package dev.wordnomad.api.word;

import static dev.wordnomad.api.support.Fixtures.NOW;
import static dev.wordnomad.api.support.Fixtures.PAIR;
import static dev.wordnomad.api.support.Fixtures.daysAgo;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import org.junit.jupiter.api.Test;

class WordProgressTest {

    @Test
    void recordingAnAnswerStartsFromTheFadedScore() {
        WordProgress word = new WordProgress(PAIR, "de-fiets", "de fiets", "bike", 100, daysAgo(1));

        word.recordAnswer(true, NOW);

        assertThat(word.getScore()).isCloseTo(100, within(0.001)); // 85 + 20, capped
        assertThat(word.getLastUsedAt()).isEqualTo(NOW);
        assertThat(word.getCorrectCount()).isEqualTo(1);
    }
}
