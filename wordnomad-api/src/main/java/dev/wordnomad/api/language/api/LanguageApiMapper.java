package dev.wordnomad.api.language.api;

import dev.wordnomad.api.generated.model.DialectDto;
import dev.wordnomad.api.generated.model.LanguageCatalogDto;
import dev.wordnomad.api.generated.model.LanguageDto;
import dev.wordnomad.api.generated.model.LanguagePairDto;
import dev.wordnomad.api.language.Language;
import dev.wordnomad.api.language.LanguageCatalog;
import dev.wordnomad.api.language.LanguagePair;

/** Converts the language catalog to the contract models. */
final class LanguageApiMapper {

    private LanguageApiMapper() {
    }

    static LanguageCatalogDto toDto(LanguageCatalog catalog) {
        return new LanguageCatalogDto(
                catalog.languages().stream().map(LanguageApiMapper::toDto).toList(),
                catalog.pairs().stream().map(LanguageApiMapper::toDto).toList(),
                toDto(catalog.defaultPair()));
    }

    static LanguageDto toDto(Language language) {
        return new LanguageDto(language.code().value(), language.name(), language.flag(), language.flagEmoji(),
                language.ttsVoice(), language.speechLocale(), LanguageDto.DirectionEnum.fromValue(language.direction().name()),
                language.dialects().stream().map(d -> new DialectDto(d.name(), d.locale(), d.flagEmoji())).toList());
    }

    static LanguagePairDto toDto(LanguagePair pair) {
        return new LanguagePairDto(pair.source().value(), pair.target().value());
    }
}
