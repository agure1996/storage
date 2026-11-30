package dev.wordnomad.api.conversation;

import dev.wordnomad.api.common.error.BadRequestException;
import tools.jackson.databind.JsonNode;

import java.time.Instant;

/**
 * The few facts we index about a conversation, read from the JSON the Gesprek page saves:
 * {@code {"id":"c17…","scene":"cafe","mode":"voice","level":"A1","date":1760…,"ended":true,
 * "turns":[{"role":"you","fb":{"score":4}}, …]}}.
 */
public record ConversationSummary(
        String id,
        String scene,
        String answerMode,
        String speakingLevel,
        Instant startedAt,
        Double averageScore,
        boolean ended) {

    public static ConversationSummary fromJson(JsonNode json) {
        String id = json.path("id").asString("");
        if (!id.matches("[A-Za-z0-9_-]{1,64}")) {
            throw new BadRequestException("A conversation needs an 'id' of 1-64 letters, digits, '-' or '_'.");
        }
        return new ConversationSummary(
                id,
                json.path("scene").asString("vrij"),
                json.path("mode").asString("type"),
                json.path("level").asString("A1"),
                Instant.ofEpochMilli(json.path("date").asLong(0)),
                averageScore(json.path("turns")),
                json.path("ended").asBoolean(false));
    }

    /** Average of the 1-5 scores on your messages; null when nothing was scored. */
    private static Double averageScore(JsonNode turns) {
        double total = 0;
        int count = 0;
        for (JsonNode turn : turns) {
            int score = turn.path("fb").path("score").asInt(0);
            if (score > 0) {
                total += score;
                count++;
            }
        }
        return count == 0 ? null : Math.round(total / count * 10) / 10.0;
    }
}
