package dev.wordnomad.api.conversation;

import dev.wordnomad.api.language.LanguagePair;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/** Saved conversations. Lists are always read within one language pair. */
public interface ConversationRepository extends JpaRepository<Conversation, String> {

    List<Conversation> findTop40BySourceLanguageAndTargetLanguageOrderByStartedAtDesc(String sourceLanguage, String targetLanguage);

    /** The 40 most recent conversations in {@code pair}, newest first. */
    default List<Conversation> findRecent(LanguagePair pair) {
        return findTop40BySourceLanguageAndTargetLanguageOrderByStartedAtDesc(pair.source().value(), pair.target().value());
    }
}
