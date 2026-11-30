package dev.wordnomad.api.practice;

import dev.wordnomad.api.language.LanguagePair;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.util.List;

/** Use cases for exercise answers in one language pair: record one, list recent ones. */
@Service
@Transactional(readOnly = true)
public class PracticeService {

    private final PracticeAttemptRepository repository;
    private final Clock clock;

    public PracticeService(PracticeAttemptRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    @Transactional
    public PracticeAttempt record(LanguagePair pair, PracticeMode mode, ContentLevel level, boolean correct) {
        return repository.save(new PracticeAttempt(pair, mode, level, correct, clock.instant()));
    }

    /** Attempts in {@code pair} from the last {@code window}, oldest first. */
    public List<PracticeAttempt> since(LanguagePair pair, Duration window) {
        return repository.findSince(pair, clock.instant().minus(window));
    }
}
