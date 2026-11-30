package dev.wordnomad.api.conversation;

import dev.wordnomad.api.common.error.BadRequestException;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ConversationSummaryTest {

    private final ObjectMapper mapper = new JsonMapper();

    @Test
    void readsTheFactsTheGesprekPageSaves() throws Exception {
        String json = """
                {"id":"c1760000000000","scene":"cafe","mode":"voice","level":"A1","date":1760000000000,"ended":true,
                 "turns":[{"role":"them","nl":"Hoi"},
                          {"role":"you","text":"hoi","fb":{"score":4}},
                          {"role":"you","text":"ik wil koffie","fb":{"score":3}},
                          {"role":"you","text":"how do I say bill","fb":{"score":0}}]}
                """;

        ConversationSummary summary = ConversationSummary.fromJson(mapper.readTree(json));

        assertThat(summary.id()).isEqualTo("c1760000000000");
        assertThat(summary.answerMode()).isEqualTo("voice");
        assertThat(summary.startedAt()).isEqualTo(Instant.ofEpochMilli(1760000000000L));
        assertThat(summary.averageScore()).isEqualTo(3.5); // the English question (score 0) is not counted
        assertThat(summary.ended()).isTrue();
    }

    @Test
    void rejectsAConversationWithoutAValidId() throws Exception {
        assertThatThrownBy(() -> ConversationSummary.fromJson(mapper.readTree("{\"id\":\"../etc\"}")))
                .isInstanceOf(BadRequestException.class);
    }
}
