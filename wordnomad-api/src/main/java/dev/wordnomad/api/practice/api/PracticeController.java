package dev.wordnomad.api.practice.api;

import dev.wordnomad.api.generated.api.PracticeApi;
import dev.wordnomad.api.generated.model.AttemptDto;
import dev.wordnomad.api.generated.model.RecordAttemptRequestDto;
import dev.wordnomad.api.language.LanguageCatalog;
import dev.wordnomad.api.practice.PracticeAttempt;
import dev.wordnomad.api.practice.PracticeService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.List;

/** Implements the "Practice" part of the contract. */
@RestController
public class PracticeController implements PracticeApi {

    private final PracticeService practiceService;
    private final LanguageCatalog languages;

    public PracticeController(PracticeService practiceService, LanguageCatalog languages) {
        this.practiceService = practiceService;
        this.languages = languages;
    }

    @Override
    public ResponseEntity<AttemptDto> recordAttempt(String source, String target, RecordAttemptRequestDto request) {
        PracticeAttempt saved = practiceService.record(
                languages.require(source, target),
                PracticeApiMapper.toDomain(request.getMode()),
                PracticeApiMapper.toDomain(request.getLevel()),
                request.getCorrect());
        return ResponseEntity.status(HttpStatus.CREATED).body(PracticeApiMapper.toDto(saved));
    }

    @Override
    public ResponseEntity<List<AttemptDto>> listAttempts(String source, String target, Integer days) {
        return ResponseEntity.ok(practiceService.since(languages.require(source, target), Duration.ofDays(days)).stream()
                .map(PracticeApiMapper::toDto).toList());
    }
}
