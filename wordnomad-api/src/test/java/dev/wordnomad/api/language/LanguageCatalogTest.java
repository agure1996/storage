package dev.wordnomad.api.language;

import dev.wordnomad.api.language.LanguageProperties.DialectEntry;
import dev.wordnomad.api.language.LanguageProperties.LanguageEntry;
import dev.wordnomad.api.language.LanguageProperties.PairEntry;
import dev.wordnomad.api.support.TestLanguages;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LanguageCatalogTest {

    private static final PairEntry EN_NL = new PairEntry("en-GB", "nl-NL");

    private final LanguageCatalog catalog = TestLanguages.catalog();

    private static LanguageEntry language(String code) {
        return new LanguageEntry(code, code, "XX", "voice", code, null, null);
    }

    @Test
    void resolvesASupportedPair() {
        assertThat(catalog.require("en-GB", "nl-NL")).isEqualTo(LanguagePair.of("en-GB", "nl-NL"));
        assertThat(catalog.defaultPair()).isEqualTo(LanguagePair.of("en-GB", "nl-NL"));
    }

    @Test
    void unsupportedReversedOrSameLanguagePairsAreNotAvailable() {
        assertThatThrownBy(() -> catalog.require("en-GB", "es-ES")).isInstanceOf(UnsupportedLanguagePairException.class);
        assertThatThrownBy(() -> catalog.require("nl-NL", "en-GB")).isInstanceOf(UnsupportedLanguagePairException.class);
        assertThatThrownBy(() -> catalog.require("nl-NL", "nl-NL")).isInstanceOf(UnsupportedLanguagePairException.class);
    }

    @Test
    void configurationWithAnUndefinedLanguageStopsStartUp() {
        LanguageProperties properties = new LanguageProperties(List.of(language("en-GB")), List.of(EN_NL), EN_NL);

        assertThatThrownBy(() -> new LanguageCatalog(properties))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("not in wordnomad.languages.supported");
    }

    @Test
    void defaultPairMustBeAListedPair() {
        LanguageProperties properties = new LanguageProperties(
                List.of(language("en-GB"), language("nl-NL"), language("es-ES")), List.of(EN_NL), new PairEntry("en-GB", "es-ES"));

        assertThatThrownBy(() -> new LanguageCatalog(properties)).hasMessageContaining("must also be listed");
    }

    @Test
    void badlyWrittenCodesStopStartUp() {
        LanguageProperties properties = new LanguageProperties(List.of(language("nl_nl")), List.of(EN_NL), EN_NL);

        assertThatThrownBy(() -> new LanguageCatalog(properties)).hasMessageContaining("not a language code");
    }

    private static final PairEntry EN_AR = new PairEntry("en-GB", "ar-SA");

    private static LanguageCatalog withArabic(List<DialectEntry> dialects) {
        LanguageEntry arabic = new LanguageEntry("ar-SA", "العربية", "SA", "ar-SA-ZariyahNeural", "ar-SA", TextDirection.RTL, dialects);
        return new LanguageCatalog(new LanguageProperties(List.of(language("en-GB"), arabic), List.of(EN_AR), EN_AR));
    }

    @Test
    void directionDefaultsToLeftToRightAndDialectsKeepTheirOrder() {
        LanguageCatalog catalog = withArabic(List.of(new DialectEntry("Khaleeji", "ar-AE"), new DialectEntry("Egyptian", "ar-EG")));

        assertThat(catalog.language(LanguageCode.of("en-GB"))).get().satisfies(en -> {
            assertThat(en.direction()).isEqualTo(TextDirection.LTR);
            assertThat(en.dialects()).isEmpty();
        });
        assertThat(catalog.language(LanguageCode.of("ar-SA"))).get().satisfies(ar -> {
            assertThat(ar.direction()).isEqualTo(TextDirection.RTL);
            assertThat(ar.dialects()).containsExactly(new Dialect("Khaleeji", "ar-AE"), new Dialect("Egyptian", "ar-EG"));
            assertThat(ar.defaultDialect()).contains(new Dialect("Khaleeji", "ar-AE"));
            assertThat(ar.dialects()).extracting(Dialect::flagEmoji).containsExactly("\uD83C\uDDE6\uD83C\uDDEA", "\uD83C\uDDEA\uD83C\uDDEC"); // 🇦🇪 🇪🇬
        });
    }

    @Test
    void aDialectLocaleListedTwiceStopsStartUp() {
        assertThatThrownBy(() -> withArabic(List.of(new DialectEntry("Khaleeji", "ar-AE"), new DialectEntry("Emirati", "ar-AE"))))
                .hasMessageContaining("dialect locale twice");
    }

    @Test
    void onlyAFurtherDialectIsLaidOverTheContent() {
        LanguageCatalog catalog = withArabic(List.of(new DialectEntry("Khaleeji", "ar-AE"), new DialectEntry("Egyptian", "ar-EG")));
        LanguagePair pair = LanguagePair.of("en-GB", "ar-SA");

        assertThat(catalog.furtherDialect(pair, null)).isEmpty();
        assertThat(catalog.furtherDialect(pair, "ar-AE")).isEmpty();
        assertThat(catalog.furtherDialect(pair, "ar-EG")).contains("ar-EG");
        assertThatThrownBy(() -> catalog.furtherDialect(pair, "ar-MA")).isInstanceOf(UnknownDialectException.class);
        assertThatThrownBy(() -> this.catalog.furtherDialect(LanguagePair.of("en-GB", "nl-NL"), "ar-EG"))
                .isInstanceOf(UnknownDialectException.class);
    }

    @Test
    void theFlagEmojiIsMadeFromTheCountryCode() {
        assertThat(catalog.language(LanguageCode.of("nl-NL"))).get().extracting(Language::flagEmoji).isEqualTo("\uD83C\uDDF3\uD83C\uDDF1"); // 🇳🇱
        assertThat(catalog.language(LanguageCode.of("ar-SA"))).get().extracting(Language::flagEmoji).isEqualTo("\uD83C\uDDF8\uD83C\uDDE6"); // 🇸🇦
    }

    @Test
    void aFlagThatIsNotACountryCodeStopsStartUp() {
        LanguageEntry netherlands = new LanguageEntry("nl-NL", "Nederlands", "Netherlands", "v", "nl-NL", null, null);
        assertThatThrownBy(() -> new LanguageCatalog(new LanguageProperties(List.of(language("en-GB"), netherlands), List.of(EN_NL), EN_NL)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("two-letter country code");
    }

    @Test
    void aDialectLocaleWithoutACountryStopsStartUp() {
        assertThatThrownBy(() -> withArabic(List.of(new DialectEntry("Gulf", "ar"))))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("a language and a country");
    }
}
