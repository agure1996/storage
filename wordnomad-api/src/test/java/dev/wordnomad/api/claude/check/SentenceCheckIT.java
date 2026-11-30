package dev.wordnomad.api.claude.check;

import static com.github.tomakehurst.wiremock.client.WireMock.containing;
import static com.github.tomakehurst.wiremock.client.WireMock.matchingJsonPath;
import static com.github.tomakehurst.wiremock.client.WireMock.okJson;
import static com.github.tomakehurst.wiremock.client.WireMock.postRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.urlEqualTo;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.wireMockConfig;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import com.github.tomakehurst.wiremock.client.WireMock;
import com.github.tomakehurst.wiremock.junit5.WireMockExtension;
import dev.wordnomad.api.claude.ApiUsageRepository;
import dev.wordnomad.api.support.IntegrationTest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.RegisterExtension;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

/** The sentence check end to end, with WireMock standing in for Anthropic (free and offline). */
@AutoConfigureMockMvc
@IntegrationTest
class SentenceCheckIT {

    private static final String URL = "/api/pairs/en-GB/nl-NL/sentence-checks";
    private static final ObjectMapper JSON = new JsonMapper();

    @RegisterExtension
    static WireMockExtension anthropic = WireMockExtension.newInstance().options(wireMockConfig().dynamicPort()).build();

    @DynamicPropertySource
    static void pointClaudeAtWireMock(DynamicPropertyRegistry registry) {
        registry.add("wordnomad.claude.base-url", () -> anthropic.getRuntimeInfo().getHttpBaseUrl());
        registry.add("wordnomad.claude.api-key", () -> "test-key");
    }

    @Autowired
    MockMvc mvc;
    @Autowired
    ApiUsageRepository usageRepository;

    @BeforeEach
    void startWithNoUsage() {
        usageRepository.deleteAll();
    }

    /** Anthropic's response with {@code text} as Claude's reply. */
    private static String anthropicReply(String text, String stopReason) throws Exception {
        return JSON.writeValueAsString(Map.of(
                "model", "claude-haiku-4-5-20251001",
                "content", List.of(Map.of("type", "text", "text", text)),
                "stop_reason", stopReason,
                "usage", Map.of("input_tokens", 400, "output_tokens", 80)));
    }

    private static String body(Object... keysAndValues) throws Exception {
        Map<String, Object> map = new java.util.LinkedHashMap<>();
        for (int i = 0; i < keysAndValues.length; i += 2) {
            map.put((String) keysAndValues[i], keysAndValues[i + 1]);
        }
        return JSON.writeValueAsString(map);
    }

    @Test
    void correctsExplainsTranslatesAndRecordsTheCost() throws Exception {
        String claude = JSON.writeValueAsString(Map.of(
                "corrected", "Ik ben toe aan koffie.",
                "reason", "A sentence starts with a capital and ends with a full stop.",
                "translation", "I'm ready for a coffee.",
                "words", List.of(Map.of("word", "toe aan", "meaning", "ready for"))));
        anthropic.stubFor(WireMock.post(urlEqualTo("/v1/messages")).willReturn(okJson(anthropicReply(claude, "end_turn"))));

        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body("text", "  ik ben\n toe aan koffie ")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.original").value("ik ben toe aan koffie"))
                .andExpect(jsonPath("$.corrected").value("Ik ben toe aan koffie."))
                .andExpect(jsonPath("$.changed").value(true))
                .andExpect(jsonPath("$.translation").value("I'm ready for a coffee."))
                .andExpect(jsonPath("$.words[0].word").value("toe aan"))
                .andExpect(jsonPath("$.words[0].meaning").value("ready for"))
                .andExpect(jsonPath("$.costUsd").isNumber());

        // the server built the prompt, with the cleaned text walled off between the tags
        anthropic.verify(postRequestedFor(urlEqualTo("/v1/messages"))
                .withRequestBody(matchingJsonPath("$.messages[0].content", containing("<text>\nik ben toe aan koffie\n</text>")))
                .withRequestBody(matchingJsonPath("$.max_tokens", WireMock.equalTo("700"))));
        assertThat(usageRepository.findAll()).singleElement()
                .satisfies(usage -> assertThat(usage.getPurpose()).isEqualTo("check"));
    }

    @Test
    void anUnchangedTextIsNotMarkedChanged() throws Exception {
        String claude = JSON.writeValueAsString(Map.of("corrected", "Ik ben thuis.", "reason", "", "translation", "I'm home.", "words", List.of()));
        anthropic.stubFor(WireMock.post(urlEqualTo("/v1/messages")).willReturn(okJson(anthropicReply(claude, "end_turn"))));

        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body("text", "Ik ben thuis.")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.changed").value(false));
    }

    @Test
    void refusesEmptyTextAnUnknownDialectAndAModelThatIsNotAllowedWithoutCallingClaude() throws Exception {
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body("text", " ​ ")))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/pairs/en-GB/ar-SA/sentence-checks").contentType(MediaType.APPLICATION_JSON)
                        .content(body("text", "مرحبا", "dialect", "ar-MA")))
                .andExpect(status().isBadRequest());
        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body("text", "hallo", "model", "claude-opus-5-5")))
                .andExpect(status().isBadRequest());

        anthropic.verify(0, postRequestedFor(urlEqualTo("/v1/messages")));
    }

    @Test
    void anUnreadableAnswerIsA502WithItsReasonAndStillBilled() throws Exception {
        anthropic.stubFor(WireMock.post(urlEqualTo("/v1/messages"))
                .willReturn(okJson(anthropicReply("{\"corrected\":\"Ik ben", "max_tokens"))));

        mvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body("text", "ik ben")))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.reason").value("cutOff"));

        assertThat(usageRepository.count()).isEqualTo(1);
    }
}
