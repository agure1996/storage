package dev.wordnomad.api.conversation.api;

import dev.wordnomad.api.common.api.ApiTimes;
import dev.wordnomad.api.conversation.Conversation;
import dev.wordnomad.api.generated.model.ConversationSummaryDto;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;

/**
 * Converts conversations to and from the contract models.
 * A Spring bean (unlike the other mappers) because the free-form conversation JSON needs Jackson's ObjectMapper.
 */
@Component
class ConversationApiMapper {

    private static final TypeReference<Map<String, Object>> JSON_OBJECT = new TypeReference<>() {
    };

    private final ObjectMapper objectMapper;

    ConversationApiMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    ConversationSummaryDto toSummaryDto(Conversation c) {
        return new ConversationSummaryDto(c.getId(), c.getScene(), c.getAnswerMode(), c.getSpeakingLevel(),
                ApiTimes.utc(c.getStartedAt()), c.isEnded())
                .averageScore(c.getAverageScore());
    }

    /** The stored JSON text → a map, which Spring writes back out unchanged. */
    Map<String, Object> toJsonObject(String storedJson) {
        try {
            return objectMapper.readValue(storedJson, JSON_OBJECT);
        } catch (JacksonException corrupt) {
            throw new IllegalStateException("A stored conversation is not valid JSON.", corrupt);
        }
    }

    /** The request body (already parsed by Spring) → a JSON tree, which the service indexes and stores. */
    JsonNode toJsonTree(Map<String, Object> body) {
        return objectMapper.valueToTree(body);
    }
}
