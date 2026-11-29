package dev.wordnomad.api.content.api;

import dev.wordnomad.api.content.CourseContentService;
import dev.wordnomad.api.generated.api.ContentApi;
import dev.wordnomad.api.generated.model.ConversationGuideDto;
import dev.wordnomad.api.generated.model.DialoguesDto;
import dev.wordnomad.api.generated.model.ExampleSentencesDto;
import dev.wordnomad.api.generated.model.ListeningDrillsDto;
import dev.wordnomad.api.generated.model.PronunciationGuideDto;
import dev.wordnomad.api.generated.model.WordBankDto;
import dev.wordnomad.api.language.LanguageCatalog;
import dev.wordnomad.api.language.LanguagePair;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/**
 * Implements the "Content" part of the contract.
 * <p>
 * The word bank, sentences and dialogues take an optional {@code dialect}: a further dialect's forms (Egyptian)
 * replace the default dialect's (Khaleeji) in the {@code dialect} fields.
 * <p>
 * Responses say {@code Cache-Control: no-cache}: the browser may keep a copy but must ask before using it.
 * Together with the ETag added by {@link ContentEtagFilter}, that "ask" is answered with a tiny
 * 304 Not Modified until the content actually changes.
 */
@RestController
public class ContentController implements ContentApi {

    private final LanguageCatalog catalog;
    private final CourseContentService content;

    public ContentController(LanguageCatalog catalog, CourseContentService content) {
        this.catalog = catalog;
        this.content = content;
    }

    @Override
    public ResponseEntity<WordBankDto> getWordBank(String source, String target, String dialect) {
        LanguagePair pair = catalog.require(source, target);
        var entries = catalog.furtherDialect(pair, dialect).map(d -> content.wordBank(pair, d)).orElseGet(() -> content.wordBank(pair));
        return revalidated(ContentApiMapper.toWordBankDto(entries));
    }

    @Override
    public ResponseEntity<ExampleSentencesDto> getExampleSentences(String source, String target, String dialect) {
        LanguagePair pair = catalog.require(source, target);
        var sentences = catalog.furtherDialect(pair, dialect).map(d -> content.sentences(pair, d)).orElseGet(() -> content.sentences(pair));
        return revalidated(ContentApiMapper.toSentencesDto(sentences));
    }

    @Override
    public ResponseEntity<DialoguesDto> getDialogues(String source, String target, String dialect) {
        LanguagePair pair = catalog.require(source, target);
        var dialogues = catalog.furtherDialect(pair, dialect).map(d -> content.dialogues(pair, d)).orElseGet(() -> content.dialogues(pair));
        return revalidated(ContentApiMapper.toDialoguesDto(dialogues));
    }

    @Override
    public ResponseEntity<PronunciationGuideDto> getPronunciationGuide(String source, String target) {
        LanguagePair pair = catalog.require(source, target);
        return revalidated(ContentApiMapper.toDto(content.pronunciation(pair)));
    }

    @Override
    public ResponseEntity<ListeningDrillsDto> getListeningDrills(String source, String target) {
        LanguagePair pair = catalog.require(source, target);
        return revalidated(ContentApiMapper.toDto(content.listening(pair)));
    }

    @Override
    public ResponseEntity<ConversationGuideDto> getConversationGuide(String source, String target) {
        LanguagePair pair = catalog.require(source, target);
        return revalidated(ContentApiMapper.toDto(content.conversation(pair)));
    }

    private static <T> ResponseEntity<T> revalidated(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).body(body);
    }
}
