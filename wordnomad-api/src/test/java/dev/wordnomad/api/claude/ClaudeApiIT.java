package dev.wordnomad.api.claude;

import dev.wordnomad.api.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The test profile has no API key, so the proxy must say so clearly instead of calling Anthropic. */
@AutoConfigureMockMvc
@IntegrationTest
class ClaudeApiIT {

    @Autowired
    MockMvc mvc;

    @Test
    void reportsThatNoKeyIsConfigured() throws Exception {
        mvc.perform(post("/api/pairs/en-GB/nl-NL/conversation-marks").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"scene\":\"cafe\",\"style\":\"clear\",\"level\":\"A1\",\"turns\":[{\"role\":\"you\",\"text\":\"Hallo\"}]}"))
                .andExpect(status().isServiceUnavailable());

        mvc.perform(get("/api/claude/usage"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.configured").value(false));
    }

    @Test
    void anEmptyMessageIsRejected() throws Exception {
        mvc.perform(post("/api/pairs/en-GB/nl-NL/conversation-marks").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"scene\":\"cafe\",\"style\":\"clear\",\"level\":\"A1\",\"turns\":[{\"role\":\"you\",\"text\":\" \"}]}"))
                .andExpect(status().isBadRequest());
    }
}
