package dev.wordnomad.api.word;

import static dev.wordnomad.api.support.Fixtures.NOW;
import static dev.wordnomad.api.support.Fixtures.daysAgo;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class WordScoringTest {

    @Nested
    class Decay {

        @Test
        void keepsFullScoreOnTheSameDay() {
            assertThat(WordScoring.currentScore(80, NOW, NOW)).isEqualTo(80);
        }

        @Test
        void loses15PercentPerDay() {
            assertThat(WordScoring.currentScore(100, daysAgo(1), NOW)).isCloseTo(85, within(0.001));
            assertThat(WordScoring.currentScore(100, daysAgo(2), NOW)).isCloseTo(72.25, within(0.001));
        }

        @Test
        void ignoresTimestampsInTheFuture() {
            assertThat(WordScoring.currentScore(60, NOW.plusSeconds(3600), NOW)).isEqualTo(60);
        }
    }

    @Nested
    class Answers {

        @ParameterizedTest(name = "{0} answered {1} -> {2}")
        @CsvSource({
                "50, true, 70",
                "50, false, 35",
                "95, true, 100",   // capped at 100
                "10, false, 0"     // never below 0
        })
        void addsOrSubtractsAndStaysInRange(double current, boolean correct, double expected) {
            assertThat(WordScoring.afterAnswer(current, correct)).isEqualTo(expected);
        }

        @Test
        void firstAnswerStartsAt50WhenRightAnd15WhenWrong() {
            assertThat(WordScoring.firstScore(true)).isEqualTo(50);
            assertThat(WordScoring.firstScore(false)).isEqualTo(15);
        }
    }

    @ParameterizedTest
    @CsvSource({"100, STRONG", "75, STRONG", "74.9, OK", "50, OK", "49, FADING", "25, FADING", "24, LOST", "0, LOST"})
    void putsScoresInTheRightBand(double score, WordBand expected) {
        assertThat(WordBand.of(score)).isEqualTo(expected);
    }

    @Test
    void wordIsKnownFrom50() {
        assertThat(WordScoring.isKnown(50)).isTrue();
        assertThat(WordScoring.isKnown(49.9)).isFalse();
    }
}
