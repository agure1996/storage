package dev.wordnomad.api.content;

import dev.wordnomad.api.language.LanguagePair;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;

/**
 * Course content for a pair. Content only changes with a new release, so each piece is read once and then
 * served from memory ({@code @Cacheable}, see {@code CacheConfig}).
 * <p>
 * Why an in-memory cache and not Redis: there is one server and the data is small and read-only.
 * Redis would only help if several servers had to share one cache.
 */
@Service
public class CourseContentService {

    /** Name of the cache holding every pair's content. */
    public static final String CACHE = "course-content";

    private final CourseContentSource source;

    public CourseContentService(CourseContentSource source) {
        this.source = source;
    }

    /** The word bank, most common word first. */
    @Cacheable(cacheNames = CACHE, key = "#pair.toString() + ':word-bank'")
    public List<WordBankEntry> wordBank(LanguagePair pair) {
        return source.readList(pair, ContentFile.WORD_BANK, WordBankEntry.class);
    }

    @Cacheable(cacheNames = CACHE, key = "#pair.toString() + ':sentences'")
    public List<ExampleSentence> sentences(LanguagePair pair) {
        return source.readList(pair, ContentFile.SENTENCES, ExampleSentence.class);
    }

    /** Dialogues, easiest first (the file's order within a level is kept). */
    @Cacheable(cacheNames = CACHE, key = "#pair.toString() + ':dialogues'")
    public List<Dialogue> dialogues(LanguagePair pair) {
        return source.readList(pair, ContentFile.DIALOGUES, Dialogue.class).stream()
                .sorted(Comparator.comparing(Dialogue::level))
                .toList();
    }

    /**
     * The word bank with a further dialect's forms (Egyptian) in place of the default's.
     *
     * @param dialect the further dialect's locale, e.g. "ar-EG"
     */
    @Cacheable(cacheNames = CACHE, key = "#pair.toString() + ':word-bank:' + #dialect")
    public List<WordBankEntry> wordBank(LanguagePair pair, String dialect) {
        DialectForms forms = source.readDialectForms(pair, dialect);
        return source.readList(pair, ContentFile.WORD_BANK, WordBankEntry.class).stream().map(forms::applyTo).toList();
    }

    /** The example sentences with a further dialect's forms; see {@link #wordBank(LanguagePair, String)}. */
    @Cacheable(cacheNames = CACHE, key = "#pair.toString() + ':sentences:' + #dialect")
    public List<ExampleSentence> sentences(LanguagePair pair, String dialect) {
        DialectForms forms = source.readDialectForms(pair, dialect);
        return source.readList(pair, ContentFile.SENTENCES, ExampleSentence.class).stream().map(forms::applyTo).toList();
    }

    /** The dialogues with a further dialect's forms; see {@link #wordBank(LanguagePair, String)}. */
    @Cacheable(cacheNames = CACHE, key = "#pair.toString() + ':dialogues:' + #dialect")
    public List<Dialogue> dialogues(LanguagePair pair, String dialect) {
        DialectForms forms = source.readDialectForms(pair, dialect);
        return source.readList(pair, ContentFile.DIALOGUES, Dialogue.class).stream()
                .sorted(Comparator.comparing(Dialogue::level))
                .map(forms::applyTo)
                .toList();
    }

    @Cacheable(cacheNames = CACHE, key = "#pair.toString() + ':pronunciation'")
    public PronunciationGuide pronunciation(LanguagePair pair) {
        return source.readOne(pair, ContentFile.PRONUNCIATION, PronunciationGuide.class);
    }

    @Cacheable(cacheNames = CACHE, key = "#pair.toString() + ':listening'")
    public ListeningDrills listening(LanguagePair pair) {
        return source.readOne(pair, ContentFile.LISTENING, ListeningDrills.class);
    }

    @Cacheable(cacheNames = CACHE, key = "#pair.toString() + ':conversation'")
    public ConversationGuide conversation(LanguagePair pair) {
        return source.readOne(pair, ContentFile.CONVERSATION, ConversationGuide.class);
    }
}
