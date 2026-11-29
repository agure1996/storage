package dev.wordnomad.api.progress.api;

import dev.wordnomad.api.generated.api.ProgressApi;
import dev.wordnomad.api.generated.model.ProgressDto;
import dev.wordnomad.api.language.LanguageCatalog;
import dev.wordnomad.api.progress.ProgressService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/** Implements the "Progress" part of the contract. */
@RestController
public class ProgressController implements ProgressApi {

    private final ProgressService progressService;
    private final LanguageCatalog languages;

    public ProgressController(ProgressService progressService, LanguageCatalog languages) {
        this.progressService = progressService;
        this.languages = languages;
    }

    @Override
    public ResponseEntity<ProgressDto> getProgress(String source, String target) {
        return ResponseEntity.ok(ProgressApiMapper.toDto(progressService.currentProgress(languages.require(source, target))));
    }
}
