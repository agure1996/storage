package dev.wordnomad.api.language.api;

import dev.wordnomad.api.generated.api.LanguagesApi;
import dev.wordnomad.api.generated.model.LanguageCatalogDto;
import dev.wordnomad.api.language.LanguageCatalog;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/** Implements the "Languages" part of the contract: what the language picker shows. */
@RestController
public class LanguageController implements LanguagesApi {

    private final LanguageCatalog catalog;

    public LanguageController(LanguageCatalog catalog) {
        this.catalog = catalog;
    }

    @Override
    public ResponseEntity<LanguageCatalogDto> getLanguages() {
        return ResponseEntity.ok(LanguageApiMapper.toDto(catalog));
    }
}
