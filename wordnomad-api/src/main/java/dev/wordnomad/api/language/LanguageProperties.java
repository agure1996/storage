package dev.wordnomad.api.language;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * The languages and pairs this server offers, bound from {@code wordnomad.languages.*} in application.yml.
 * Field checks happen here; checks across fields (does every pair use a defined language?) happen in
 * {@link LanguageCatalog}. Either way, bad configuration stops the app at start-up, not at the first request.
 * <p>
 * A list with a {@code code} field rather than a map keyed by code: Spring lower-cases map keys,
 * which would turn "nl-NL" into "nl-nl".
 */
@Validated
@ConfigurationProperties(prefix = "wordnomad.languages")
public record LanguageProperties(
        @NotEmpty List<@Valid LanguageEntry> supported,
        @NotEmpty List<@Valid PairEntry> pairs,
        @NotNull @Valid PairEntry defaultPair) {

    /**
     * One {@code supported} entry. {@code direction} is optional (left to right when missing).
     * {@code dialects} is optional: spoken varieties taught alongside, the default first.
     */
    public record LanguageEntry(
            @NotBlank String code,
            @NotBlank String name,
            @NotBlank String flag,
            @NotBlank String ttsVoice,
            @NotBlank String speechLocale,
            TextDirection direction,
            List<@Valid DialectEntry> dialects) {
    }

    /** One dialect of a language: what learners call it and the locale it is spoken with, e.g. Egyptian, ar-EG. */
    public record DialectEntry(@NotBlank String name, @NotBlank String locale) {
    }

    public record PairEntry(@NotBlank String source, @NotBlank String target) {
    }
}
