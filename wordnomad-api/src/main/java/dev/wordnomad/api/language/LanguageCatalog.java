package dev.wordnomad.api.language;

import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * The one place that knows which languages and pairs exist. Built from {@link LanguageProperties}
 * and checked once at start-up, so a typo in application.yml stops the app instead of causing odd 404s later.
 * <p>
 * To add a language: add it under {@code wordnomad.languages.supported} and add a pair. No code changes.
 */
@Component
public class LanguageCatalog {

    private final Map<LanguageCode, Language> languages = new LinkedHashMap<>();
    private final List<LanguagePair> pairs;
    private final LanguagePair defaultPair;

    public LanguageCatalog(LanguageProperties properties) {
        for (LanguageProperties.LanguageEntry entry : properties.supported()) {
            LanguageCode code = configured(entry.code());
            Language language;
            try {
                language = new Language(code, entry.name(), entry.flag(), entry.ttsVoice(), entry.speechLocale(),
                        entry.direction() == null ? TextDirection.LTR : entry.direction(), dialectsOf(entry));
            } catch (IllegalArgumentException e) {
                throw new IllegalStateException("In wordnomad.languages, " + code + ": " + e.getMessage(), e);
            }
            if (languages.put(code, language) != null) {
                throw new IllegalStateException("Language " + code + " is listed twice in wordnomad.languages.supported.");
            }
        }
        this.pairs = properties.pairs().stream().map(this::definedPair).distinct().toList();
        this.defaultPair = definedPair(properties.defaultPair());
        if (!pairs.contains(defaultPair)) {
            throw new IllegalStateException("The default pair " + defaultPair + " must also be listed in wordnomad.languages.pairs.");
        }
    }

    public List<Language> languages() {
        return List.copyOf(languages.values());
    }

    public List<LanguagePair> pairs() {
        return pairs;
    }

    /** The pair the web app opens with until you choose another. */
    public LanguagePair defaultPair() {
        return defaultPair;
    }

    public Optional<Language> language(LanguageCode code) {
        return Optional.ofNullable(languages.get(code));
    }

    /**
     * The supported pair for two codes from a request.
     * The contract already rejected badly formed codes (400), so here only "not supported" is possible (404).
     */
    public LanguagePair require(String source, String target) {
        try {
            LanguagePair pair = LanguagePair.of(source, target);
            if (pairs.contains(pair)) {
                return pair;
            }
        } catch (IllegalArgumentException malformedOrSame) {
            // fall through: same "not available" answer as an unknown pair
        }
        throw new UnsupportedLanguagePairException(source, target);
    }

    /**
     * The dialect a content request asked for, when it is not the default one: the default's forms are in the content
     * files themselves, every other dialect's are laid over them (see {@code CourseContentService}).
     *
     * @param requested the {@code dialect} query parameter, or null
     * @return the locale of a further dialect, or empty for the default (asked for or left out)
     * @throws UnknownDialectException when the target language isn't taught with that dialect
     */
    public Optional<String> furtherDialect(LanguagePair pair, String requested) {
        if (requested == null) {
            return Optional.empty();
        }
        Language target = languages.get(pair.target());
        Dialect dialect = target.dialect(requested).orElseThrow(() -> new UnknownDialectException(target.code(), requested));
        return target.defaultDialect().filter(dialect::equals).isPresent() ? Optional.empty() : Optional.of(dialect.locale());
    }

    private LanguagePair definedPair(LanguageProperties.PairEntry entry) {
        LanguagePair pair = new LanguagePair(configured(entry.source()), configured(entry.target()));
        if (!languages.containsKey(pair.source()) || !languages.containsKey(pair.target())) {
            throw new IllegalStateException("Pair " + pair + " uses a language that is not in wordnomad.languages.supported.");
        }
        return pair;
    }

    private static LanguageCode configured(String code) {
        try {
            return LanguageCode.of(code);
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException("In wordnomad.languages: " + e.getMessage(), e);
        }
    }

    private static List<Dialect> dialectsOf(LanguageProperties.LanguageEntry entry) {
        if (entry.dialects() == null) {
            return List.of();
        }
        List<Dialect> dialects;
        try {
            dialects = entry.dialects().stream().map(d -> new Dialect(d.name(), d.locale())).toList();
        } catch (IllegalArgumentException e) {
            throw new IllegalStateException("Language " + entry.code() + ": " + e.getMessage(), e);
        }
        if (dialects.stream().map(Dialect::locale).distinct().count() != dialects.size()) {
            throw new IllegalStateException("Language " + entry.code() + " lists a dialect locale twice.");
        }
        return dialects;
    }
}
