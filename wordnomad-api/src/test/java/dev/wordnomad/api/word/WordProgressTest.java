package dev.wordnomad.api.word;

import org.junit.jupiter.api.Test;

import static dev.wordnomad.api.support.Fixtures.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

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
