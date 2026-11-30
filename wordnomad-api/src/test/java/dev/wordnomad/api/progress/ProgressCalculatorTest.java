package dev.wordnomad.api.progress;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static dev.wordnomad.api.practice.ContentLevel.WORDS;
import static dev.wordnomad.api.practice.PracticeMode.DICTATION;
import static dev.wordnomad.api.support.Fixtures.NOW;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class ProgressCalculatorTest {

    private final ProgressCalculator calculator = new ProgressCalculator(MilestoneLadder.DEFAULT);

    @Test
    void startsAtA0() {
        ProgressResult result = calculator.calculate(0, List.of(), NOW);

        assertThat(result.current().tag()).isEqualTo("A0");
        assertThat(result.next().tag()).isEqualTo("A1.1");
        assertThat(result.progressToNext()).isZero();
    }

    @Test
    void reachesA11With100KnownWords() {
        ProgressResult result = calculator.calculate(100, List.of(), NOW);

        assertThat(result.current().tag()).isEqualTo("A1.1");
        assertThat(result.next().tag()).isEqualTo("A1.2");
    }

    @Test
    void wordsAloneAreNotEnoughForA12() {
        ProgressResult result = calculator.calculate(300, List.of(), NOW);

        assertThat(result.current().tag()).isEqualTo("A1.1");
        // vocabulary done (1.0) + dictee not started (0.0) -> 50%
        assertThat(result.progressToNext()).isCloseTo(0.5, within(0.0001));
        assertThat(result.nextRequirements()).extracting(RequirementResult::met).containsExactly(true, false);
    }

    @Test
    void reachesA12WithWordsAndDictation() {
        ProgressResult result = calculator.calculate(260, passingDictation(), NOW);

        assertThat(result.current().tag()).isEqualTo("A1.2");
    }

    @Test
    void milestonesAreReachedInOrder() {
        // Enough words for A2, but no skills: stuck at A1.1, never skipping ahead.
        ProgressResult result = calculator.calculate(900, List.of(), NOW);

        assertThat(result.current().tag()).isEqualTo("A1.1");
    }

    @Test
    void neverClaimsUnmeasurableLevels() {
        ProgressCalculator tiny = new ProgressCalculator(List.of(
                Milestone.of("A0", "Beginner"),
                Milestone.locked("B1", "Zelfstandig")));

        ProgressResult result = tiny.calculate(10_000, List.of(), NOW);

        assertThat(result.current().tag()).isEqualTo("A0");
        assertThat(result.next()).isNull();
        assertThat(result.progressToNext()).isEqualTo(1.0);
    }

    private static List<AttemptSnapshot> passingDictation() {
        List<AttemptSnapshot> attempts = new ArrayList<>();
        for (int i = 0; i < 25; i++) {
            attempts.add(new AttemptSnapshot(DICTATION, WORDS, true, NOW.minusSeconds(i * 60L)));
        }
        return attempts;
    }

    @Test
    void neverDropsBelowAFullTierOnceReached() {
        // Everything faded, but A1 was reached before: still A1, working towards A2.1.
        ProgressResult result = calculator.calculate(0, List.of(), NOW, "A1");

        assertThat(result.current().tag()).isEqualTo("A1");
        assertThat(result.next().tag()).isEqualTo("A2.1");
    }

    @Test
    void theFloorDoesNotHoldYouBackAndUnknownFloorsAreIgnored() {
        assertThat(calculator.calculate(260, passingDictation(), NOW, "A0").current().tag()).isEqualTo("A1.2");
        assertThat(calculator.calculate(100, List.of(), NOW, "Z9").current().tag()).isEqualTo("A1.1");
    }

    @Test
    void onlyWholeTiersSetAFloor() {
        assertThat(MilestoneLadder.DEFAULT).filteredOn(Milestone::isTier).extracting(Milestone::tag)
                .containsExactly("A0", "A1", "A2", "B1", "B2", "C1", "C2");
    }
}
