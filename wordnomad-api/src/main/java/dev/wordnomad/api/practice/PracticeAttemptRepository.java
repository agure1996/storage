package dev.wordnomad.api.practice;

import dev.wordnomad.api.language.LanguagePair;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

/**
 * Answers are always read within one language pair. Spring Data writes the queries from the long method names;
 * the short default methods are what services call.
 */
public interface PracticeAttemptRepository extends JpaRepository<PracticeAttempt, Long> {

    List<PracticeAttempt> findBySourceLanguageAndTargetLanguageAndAttemptedAtAfterOrderByAttemptedAtAsc(
            String sourceLanguage, String targetLanguage, Instant since);

    /** Answers in {@code pair} after {@code since}, oldest first. */
    default List<PracticeAttempt> findSince(LanguagePair pair, Instant since) {
        return findBySourceLanguageAndTargetLanguageAndAttemptedAtAfterOrderByAttemptedAtAsc(
                pair.source().value(), pair.target().value(), since);
    }
}
