package dev.wordnomad.api.support;

import dev.wordnomad.api.language.LanguageCatalog;
import dev.wordnomad.api.language.LanguageProperties;
import dev.wordnomad.api.language.LanguageProperties.DialectEntry;
import dev.wordnomad.api.language.LanguageProperties.LanguageEntry;
import dev.wordnomad.api.language.LanguageProperties.PairEntry;
import dev.wordnomad.api.language.TextDirection;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

import java.util.List;

/**
 * A real {@link LanguageCatalog} with Dutch (the default pair, en-GB → nl-NL) and Arabic with two dialects, for {@code @WebMvcTest} slices,
 * which don't load application.yml's beans. Use with {@code @Import(TestLanguages.class)}.
 */
@TestConfiguration
public class TestLanguages {

    public static LanguageCatalog catalog() {
        PairEntry englishToDutch = new PairEntry("en-GB", "nl-NL");
        PairEntry englishToArabic = new PairEntry("en-GB", "ar-SA");
        return new LanguageCatalog(new LanguageProperties(
                List.of(new LanguageEntry("en-GB", "English", "GB", "en-GB-SoniaNeural", "en-GB", null, null),
                        new LanguageEntry("nl-NL", "Nederlands", "NL", "nl-NL-FennaNeural", "nl-NL", null, null),
                        new LanguageEntry("ar-SA", "العربية", "SA", "ar-SA-ZariyahNeural", "ar-SA", TextDirection.RTL,
                                List.of(new DialectEntry("Khaleeji", "ar-AE"), new DialectEntry("Egyptian", "ar-EG")))),
                List.of(englishToDutch, englishToArabic),
                englishToDutch));
    }

    @Bean
    LanguageCatalog languageCatalog() {
        return catalog();
    }
}
