package dev.wordnomad.api.word;

import dev.wordnomad.api.common.error.BadRequestException;
import dev.wordnomad.api.common.error.NotFoundException;
import dev.wordnomad.api.language.LanguagePair;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;

/** Use cases for words in one language pair: list them, record answers, count how many are known. */
@Service
@Transactional(readOnly = true)
public class WordService {

    private final WordProgressRepository repository;
    private final Clock clock;

    public WordService(WordProgressRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    /** All words in {@code pair}, weakest first, so the ones that need practice come to the top. */
    public List<WordView> listWeakestFirst(LanguagePair pair) {
        Instant now = clock.instant();
        return repository.findAllIn(pair).stream()
                .map(word -> WordView.of(word, now))
                .sorted(Comparator.comparingDouble(WordView::currentScore))
                .toList();
    }

    public WordView get(LanguagePair pair, String id) {
        WordProgress word = repository.findIn(pair, id).orElseThrow(() -> new NotFoundException("Word", id));
        return WordView.of(word, clock.instant());
    }

    /**
     * Records one answer. {@code text} and {@code translation} are only needed the first time a word is seen,
     * so it can be created; for a known word they are ignored.
     */
    @Transactional
    public WordView recordAnswer(LanguagePair pair, String id, boolean correct, String text, String translation) {
        Instant now = clock.instant();
        WordProgress word = repository.findIn(pair, id)
                .map(existing -> {
                    existing.recordAnswer(correct, now);
                    return existing;
                })
                .orElseGet(() -> createFromFirstAnswer(pair, id, correct, text, translation, now));
        return WordView.of(repository.save(word), now);
    }

    /**
     * Adds a word to practise, or corrects the text and translation of one you already have
     * (its score and history are kept). A new word starts at {@link WordScoring#ADDED_SCORE}.
     */
    @Transactional
    public WordView addWord(LanguagePair pair, String id, String text, String translation) {
        if (text == null || text.isBlank()) {
            throw new BadRequestException("A word needs its 'text'.");
        }
        Instant now = clock.instant();
        String cleanTranslation = translation == null || translation.isBlank() ? null : translation.trim();
        WordProgress word = repository.findIn(pair, id)
                .map(existing -> {
                    existing.rename(text.trim(), cleanTranslation);
                    return existing;
                })
                .orElseGet(() -> WordProgress.added(pair, id, text.trim(), cleanTranslation, now));
        return WordView.of(repository.save(word), now);
    }

    public WordStats stats(LanguagePair pair) {
        Instant now = clock.instant();
        int strong = 0, ok = 0, fading = 0, lost = 0, known = 0;
        List<WordProgress> words = repository.findAllIn(pair);
        for (WordProgress word : words) {
            double current = word.currentScore(now);
            switch (WordBand.of(current)) {
                case STRONG -> strong++;
                case OK -> ok++;
                case FADING -> fading++;
                case LOST -> lost++;
            }
            if (WordScoring.isKnown(current)) {
                known++;
            }
        }
        return new WordStats(strong, ok, fading, lost, known, words.size());
    }

    /** Number of words in {@code pair} whose current score is 50 or more. Used for level milestones. */
    public int countKnownWords(LanguagePair pair) {
        return stats(pair).known();
    }

    private WordProgress createFromFirstAnswer(LanguagePair pair, String id, boolean correct, String text,
                                               String translation, Instant now) {
        if (text == null || text.isBlank()) {
            throw new BadRequestException("Word '" + id + "' is new, so 'text' is required.");
        }
        return WordProgress.firstAnswer(pair, id, text.trim(), translation, correct, now);
    }
}
