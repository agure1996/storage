package dev.wordnomad.api.word.api;

import dev.wordnomad.api.generated.api.WordsApi;
import dev.wordnomad.api.generated.model.AddWordRequestDto;
import dev.wordnomad.api.generated.model.AnswerRequestDto;
import dev.wordnomad.api.generated.model.WordDto;
import dev.wordnomad.api.generated.model.WordStatsDto;
import dev.wordnomad.api.language.LanguageCatalog;
import dev.wordnomad.api.word.WordService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Implements the "Words" part of contract/wordnomad-api.yaml. Paths, validation and JSON shapes
 * come from the generated {@link WordsApi} interface; this class only resolves the language pair,
 * maps and delegates.
 */
@RestController
public class WordController implements WordsApi {

    private final WordService wordService;
    private final LanguageCatalog languages;

    public WordController(WordService wordService, LanguageCatalog languages) {
        this.wordService = wordService;
        this.languages = languages;
    }

    @Override
    public ResponseEntity<List<WordDto>> listWords(String source, String target) {
        return ResponseEntity.ok(wordService.listWeakestFirst(languages.require(source, target)).stream()
                .map(WordApiMapper::toDto).toList());
    }

    @Override
    public ResponseEntity<WordStatsDto> getWordStats(String source, String target) {
        return ResponseEntity.ok(WordApiMapper.toDto(wordService.stats(languages.require(source, target))));
    }

    @Override
    public ResponseEntity<WordDto> getWord(String source, String target, String id) {
        return ResponseEntity.ok(WordApiMapper.toDto(wordService.get(languages.require(source, target), id)));
    }

    @Override
    public ResponseEntity<WordDto> addWord(String source, String target, String id, AddWordRequestDto word) {
        return ResponseEntity.ok(WordApiMapper.toDto(wordService.addWord(languages.require(source, target), id,
                word.getText(), word.getTranslation())));
    }

    @Override
    public ResponseEntity<WordDto> recordWordAnswer(String source, String target, String id, AnswerRequestDto answer) {
        return ResponseEntity.ok(WordApiMapper.toDto(wordService.recordAnswer(languages.require(source, target), id,
                answer.getCorrect(), answer.getText(), answer.getTranslation())));
    }
}
