package dev.wordnomad.api.progress;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static dev.wordnomad.api.practice.ContentLevel.SENTENCES;
import static dev.wordnomad.api.practice.ContentLevel.WORDS;
import static dev.wordnomad.api.practice.PracticeMode.COMPREHENSION;
import static dev.wordnomad.api.practice.PracticeMode.DICTATION;
import static dev.wordnomad.api.support.Fixtures.NOW;
import static dev.wordnomad.api.support.Fixtures.daysAgo;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class SkillScoreTest {

    @Test
    void countsOnlyTheMatchingExercise() {
        List<AttemptSnapshot> attempts = List.of(
                new AttemptSnapshot(DICTATION, WORDS, true, NOW),
                new AttemptSnapshot(DICTATION, SENTENCES, false, NOW),
                new AttemptSnapshot(COMPREHENSION, WORDS, false, NOW));

        SkillScore score = SkillScore.of(attempts, DICTATION, WORDS, NOW);

        assertThat(score.answers()).isEqualTo(1);
        assertThat(score.accuracy()).isEqualTo(1.0);
    }

    @Test
    void ignoresAnswersOlderThan14Days() {
        List<AttemptSnapshot> attempts = List.of(
                new AttemptSnapshot(DICTATION, WORDS, false, daysAgo(15)),
                new AttemptSnapshot(DICTATION, WORDS, true, daysAgo(1)));

        assertThat(SkillScore.of(attempts, DICTATION, WORDS, NOW).answers()).isEqualTo(1);
    }

    @Test
    void newerAnswersWeighMore() {
        List<AttemptSnapshot> attempts = List.of(
                new AttemptSnapshot(DICTATION, WORDS, false, daysAgo(10)),
                new AttemptSnapshot(DICTATION, WORDS, true, NOW));

        // weights: wrong 0.85^10 ≈ 0.197, right 1.0 -> accuracy ≈ 0.835
        assertThat(SkillScore.of(attempts, DICTATION, WORDS, NOW).accuracy()).isCloseTo(0.835, within(0.002));
    }

    @Test
    void passesWith20AnswersAt70Percent() {
        List<AttemptSnapshot> attempts = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            attempts.add(new AttemptSnapshot(DICTATION, WORDS, i % 4 != 0, NOW)); // 75% right
        }
        SkillScore score = SkillScore.of(attempts, DICTATION, WORDS, NOW);

        assertThat(score.passed()).isTrue();
        assertThat(score.progress()).isEqualTo(1.0);
    }

    @Test
    void notEnoughAnswersMeansNotPassedEvenIfAllRight() {
        List<AttemptSnapshot> attempts = List.of(new AttemptSnapshot(DICTATION, WORDS, true, NOW));
        SkillScore score = SkillScore.of(attempts, DICTATION, WORDS, NOW);

        assertThat(score.passed()).isFalse();
        assertThat(score.progress()).isCloseTo(0.05, within(0.0001));
    }

    @Test
    void noAnswersGivesZero() {
        SkillScore score = SkillScore.of(List.of(), DICTATION, WORDS, NOW);
        assertThat(score).isEqualTo(new SkillScore(0, 0));
    }
}
