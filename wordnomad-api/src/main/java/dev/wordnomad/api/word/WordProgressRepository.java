package dev.wordnomad.api.word;

import dev.wordnomad.api.language.LanguagePair;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * Words are always read within one language pair. The default methods take a {@link LanguagePair}
 * so services never deal with the two string columns themselves.
 */
public interface WordProgressRepository extends JpaRepository<WordProgress, WordProgressId> {

    List<WordProgress> findBySourceLanguageAndTargetLanguage(String sourceLanguage, String targetLanguage);

    default List<WordProgress> findAllIn(LanguagePair pair) {
        return findBySourceLanguageAndTargetLanguage(pair.source().value(), pair.target().value());
    }

    default Optional<WordProgress> findIn(LanguagePair pair, String id) {
        return findById(new WordProgressId(pair.source().value(), pair.target().value(), id));
    }
}
