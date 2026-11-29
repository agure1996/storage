package dev.wordnomad.api.word;

import static dev.wordnomad.api.support.Fixtures.NOW;
import static dev.wordnomad.api.support.Fixtures.PAIR;
import static dev.wordnomad.api.support.Fixtures.daysAgo;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import dev.wordnomad.api.common.error.BadRequestException;
import dev.wordnomad.api.common.error.NotFoundException;
import dev.wordnomad.api.support.Fixtures;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class WordServiceTest {

    @Mock
    WordProgressRepository repository;

    WordService service;

    @BeforeEach
    void setUp() {
        service = new WordService(repository, Fixtures.fixedClock());
    }

    @Test
    void firstAnswerCreatesTheWord() {
        when(repository.findIn(PAIR, "de-fiets")).thenReturn(Optional.empty());
        when(repository.save(any())).thenAnswer(call -> call.getArgument(0));

        WordView response = service.recordAnswer(PAIR, "de-fiets", true, "de fiets", "bike");

        assertThat(response.currentScore()).isEqualTo(50);
        assertThat(response.correctCount()).isEqualTo(1);
        assertThat(response.lastUsedAt()).isEqualTo(NOW);
    }

    @Test
    void addedWordStartsFadingSoItIsReviewedSoon() {
        when(repository.findIn(PAIR, "de-fiets")).thenReturn(Optional.empty());
        when(repository.save(any())).thenAnswer(call -> call.getArgument(0));

        WordView added = service.addWord(PAIR, "de-fiets", " de fiets ", "bike");

        assertThat(added.currentScore()).isEqualTo(30);
        assertThat(added.band()).isEqualTo(WordBand.FADING);
        assertThat(added.text()).isEqualTo("de fiets");
        assertThat(added.correctCount()).isZero();
    }

    @Test
    void addingAWordYouHaveKeepsItsScore() {
        WordProgress existing = new WordProgress(PAIR, "de-fiets", "de fits", null, 90, NOW);
        when(repository.findIn(PAIR, "de-fiets")).thenReturn(Optional.of(existing));
        when(repository.save(any())).thenAnswer(call -> call.getArgument(0));

        WordView renamed = service.addWord(PAIR, "de-fiets", "de fiets", "bike");

        assertThat(renamed.text()).isEqualTo("de fiets");
        assertThat(renamed.translation()).isEqualTo("bike");
        assertThat(renamed.currentScore()).isEqualTo(90);
    }

    @Test
    void firstAnswerWithoutTheDutchWordIsRejected() {
        when(repository.findIn(PAIR, "onbekend")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.recordAnswer(PAIR, "onbekend", true, null, null))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void missingWordIsNotFound() {
        when(repository.findIn(PAIR, "nergens")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get(PAIR, "nergens")).isInstanceOf(NotFoundException.class);
    }

    @Test
    void statsCountWordsPerBandUsingTodaysScore() {
        when(repository.findAllIn(PAIR)).thenReturn(List.of(
                new WordProgress(PAIR, "a", "a", null, 90, NOW),          // strong
                new WordProgress(PAIR, "b", "b", null, 100, daysAgo(3)),  // 61.4 -> ok
                new WordProgress(PAIR, "c", "c", null, 30, NOW),          // fading
                new WordProgress(PAIR, "d", "d", null, 10, NOW)));        // lost

        WordStats stats = service.stats(PAIR);

        assertThat(stats).isEqualTo(new WordStats(1, 1, 1, 1, 2, 4));
    }

    @Test
    void listPutsWeakestWordsFirst() {
        when(repository.findAllIn(PAIR)).thenReturn(List.of(
                new WordProgress(PAIR, "sterk", "sterk", null, 90, NOW),
                new WordProgress(PAIR, "zwak", "zwak", null, 20, NOW)));

        assertThat(service.listWeakestFirst(PAIR)).extracting(WordView::id).containsExactly("zwak", "sterk");
    }
}
