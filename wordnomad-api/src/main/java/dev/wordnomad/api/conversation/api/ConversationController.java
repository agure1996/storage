package dev.wordnomad.api.conversation.api;

import com.fasterxml.jackson.databind.JsonNode;
import dev.wordnomad.api.common.error.BadRequestException;
import dev.wordnomad.api.conversation.ConversationService;
import dev.wordnomad.api.generated.api.ConversationsApi;
import dev.wordnomad.api.generated.model.ConversationSummaryDto;
import dev.wordnomad.api.language.LanguageCatalog;
import dev.wordnomad.api.language.LanguagePair;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/** Implements the "Conversations" part of the contract. */
@RestController
public class ConversationController implements ConversationsApi {

    private final ConversationService conversationService;
    private final ConversationApiMapper mapper;
    private final LanguageCatalog languages;

    public ConversationController(ConversationService conversationService, ConversationApiMapper mapper,
                                  LanguageCatalog languages) {
        this.conversationService = conversationService;
        this.mapper = mapper;
        this.languages = languages;
    }

    @Override
    public ResponseEntity<List<ConversationSummaryDto>> listConversations(String source, String target) {
        return ResponseEntity.ok(conversationService.recent(languages.require(source, target)).stream()
                .map(mapper::toSummaryDto).toList());
    }

    @Override
    public ResponseEntity<Map<String, Object>> getConversation(String source, String target, String id) {
        return ResponseEntity.ok(mapper.toJsonObject(conversationService.payload(languages.require(source, target), id)));
    }

    @Override
    public ResponseEntity<ConversationSummaryDto> saveConversation(String source, String target, String id,
                                                                   Map<String, Object> body) {
        LanguagePair pair = languages.require(source, target);
        JsonNode conversation = mapper.toJsonTree(body);
        if (!id.equals(conversation.path("id").asText())) {
            throw new BadRequestException("The id in the URL and in the body must match.");
        }
        return ResponseEntity.ok(mapper.toSummaryDto(conversationService.save(pair, conversation)));
    }
}
