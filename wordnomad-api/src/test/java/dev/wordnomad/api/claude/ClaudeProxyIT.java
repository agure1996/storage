package dev.wordnomad.api.claude;

import static com.github.tomakehurst.wiremock.client.WireMock.aResponse;
import static com.github.tomakehurst.wiremock.client.WireMock.containing;
import static org.assertj.core.api.Assertions.assertThat;
import static com.github.tomakehurst.wiremock.client.WireMock.equalTo;
import static com.github.tomakehurst.wiremock.client.WireMock.matchingJsonPath;
import static com.github.tomakehurst.wiremock.client.WireMock.notContaining;
import static com.github.tomakehurst.wiremock.client.WireMock.okJson;
import static com.github.tomakehurst.wiremock.client.WireMock.postRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.urlEqualTo;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.wireMockConfig;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.github.tomakehurst.wiremock.client.WireMock;
import com.github.tomakehurst.wiremock.junit5.WireMockExtension;
import dev.wordnomad.api.support.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.RegisterExtension;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

/**
 * The whole proxy, end to end: browser-style request → controller → service → real HTTP client → WireMock.
 * WireMock stands in for Anthropic, so this test costs nothing and works offline.
 */
@AutoConfigureMockMvc
@IntegrationTest
class ClaudeProxyIT {

    @RegisterExtension
    static WireMockExtension anthropic = WireMockExtension.newInstance()
            .options(wireMockConfig().dynamicPort())
            .build();

    @DynamicPropertySource
    static void pointClaudeAtWireMock(DynamicPropertyRegistry registry) {
        registry.add("wordnomad.claude.base-url", () -> anthropic.getRuntimeInfo().getHttpBaseUrl());
        registry.add("wordnomad.claude.api-key", () -> "test-key");
    }

    @Autowired
    MockMvc mvc;
    @Autowired
    ApiUsageRepository usageRepository;

    private static final String MARK = "/api/pairs/en-GB/nl-NL/conversation-marks";
    private static final String REVIEW = "/api/pairs/en-GB/nl-NL/conversation-reviews";

    /** Gesprek marking one typed message in the café scene: ids, the level and the turns, never a prompt. */
    private static String mark(String text, String model) {
        return """
                {"scene":"cafe","style":"clear","level":"A1",%s"turns":[
                  {"role":"them","nl":"Goedemiddag! Wat mag het zijn?","style":"clear"},
                  {"role":"you","text":"%s","voice":false}]}""".formatted(model == null ? "" : "\"model\":\"" + model + "\",", text);
    }

    @BeforeEach
    void startWithNoUsage() {
        usageRepository.deleteAll();
    }

    @Test
    void forwardsThePromptAndRecordsTheCost() throws Exception {
        anthropic.stubFor(WireMock.post(urlEqualTo("/v1/messages")).willReturn(okJson("""
                {"model":"claude-haiku-4-5-20251001","content":[{"type":"text","text":"{\\"score\\":4}"}],
                 "usage":{"input_tokens":1000,"output_tokens":200}}""")));

        mvc.perform(post(MARK)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mark("Ik heb een koffie besteld.", null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.text").value("{\"score\":4}"))
                .andExpect(jsonPath("$.inputTokens").value(1000))
                .andExpect(jsonPath("$.costUsd").value(0.002));   // 1000 × $1/M + 200 × $5/M

        anthropic.verify(1, postRequestedFor(urlEqualTo("/v1/messages")).withHeader("x-api-key", equalTo("test-key"))
                .withRequestBody(notContaining("thinking")));   // Haiku 4.5 has no thinking setting in application.yml

        mvc.perform(get("/api/claude/usage"))
                .andExpect(jsonPath("$.calls").value(1))
                .andExpect(jsonPath("$.configured").value(true));
    }

    @Test
    void upstreamRateLimitBecomesA429Problem() throws Exception {
        anthropic.stubFor(WireMock.post(urlEqualTo("/v1/messages")).willReturn(aResponse().withStatus(429)));

        mvc.perform(post(MARK)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mark("Hallo", null)))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.reason").value("rateLimited"))
                .andExpect(jsonPath("$.detail").exists());
    }

    @Test
    void sonnetGetsTheThinkingSettingFromApplicationYml() throws Exception {
        anthropic.stubFor(WireMock.post(urlEqualTo("/v1/messages")).willReturn(okJson("""
                {"model":"claude-sonnet-5-5","content":[{"type":"text","text":"{}"}],
                 "stop_reason":"end_turn","usage":{"input_tokens":10,"output_tokens":2}}""")));

        mvc.perform(post(MARK)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mark("Hallo", "claude-sonnet-5-5")))
                .andExpect(status().isOk());

        anthropic.verify(postRequestedFor(urlEqualTo("/v1/messages"))
                .withRequestBody(matchingJsonPath("$.thinking.type", equalTo("between_tools"))));
    }

    @Test
    void aRejectedRequestSaysWhy() throws Exception {
        anthropic.stubFor(WireMock.post(urlEqualTo("/v1/messages")).willReturn(aResponse().withStatus(400)
                .withHeader("Content-Type", "application/json")
                .withBody("""
                        {"type":"error","error":{"type":"invalid_request_error",
                         "message":"thinking.type: 'disabled' is not supported for this model. Use 'between_tools'."}}""")));

        mvc.perform(post(MARK)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mark("Hallo", null)))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.reason").value("rejected"))
                .andExpect(jsonPath("$.upstreamMessage").value(
                        "thinking.type: 'disabled' is not supported for this model. Use 'between_tools'."));
    }

    @Test
    void aCutOffReplyIsPassedOnAndStillBilled() throws Exception {
        anthropic.stubFor(WireMock.post(urlEqualTo("/v1/messages")).willReturn(okJson("""
                {"model":"claude-haiku-4-5-20251001","content":[{"type":"text","text":"{\\"feedback\\":{\\"sc"}],
                 "stop_reason":"max_tokens","usage":{"input_tokens":1000,"output_tokens":800}}""")));

        mvc.perform(post(MARK)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mark("Hallo", null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stopReason").value("max_tokens"));

        mvc.perform(get("/api/claude/usage")).andExpect(jsonPath("$.calls").value(1));
    }

    @Test
    void theServerBuildsGespreksPromptFromIdsAndTheTurns() throws Exception {
        anthropic.stubFor(WireMock.post(urlEqualTo("/v1/messages")).willReturn(okJson("""
                {"model":"claude-haiku-4-5-20251001","content":[{"type":"text","text":"{}"}],
                 "usage":{"input_tokens":10,"output_tokens":2}}""")));

        mvc.perform(post(MARK).contentType(MediaType.APPLICATION_JSON).content(mark("ik heb het fiets", null)))
                .andExpect(status().isOk());

        anthropic.verify(postRequestedFor(urlEqualTo("/v1/messages"))
                .withRequestBody(matchingJsonPath("$.messages[0].content", containing("marks the learner's LAST message")))
                .withRequestBody(matchingJsonPath("$.messages[0].content", containing("The learner's last message to mark: \"\"\"ik heb het fiets\"\"\"")))
                .withRequestBody(matchingJsonPath("$.messages[0].content", containing("\"het fiets\" should be \"de fiets\"")))
                .withRequestBody(matchingJsonPath("$.max_tokens", equalTo("800"))));
    }

    @Test
    void theReviewIsBuiltOnTheServerToo() throws Exception {
        anthropic.stubFor(WireMock.post(urlEqualTo("/v1/messages")).willReturn(okJson("""
                {"model":"claude-haiku-4-5-20251001","content":[{"type":"text","text":"{}"}],
                 "usage":{"input_tokens":10,"output_tokens":2}}""")));

        mvc.perform(post(REVIEW).contentType(MediaType.APPLICATION_JSON).content("""
                        {"scene":"cafe","turns":[
                          {"role":"them","nl":"Wat mag het zijn?","style":"clear"},
                          {"role":"you","text":"ik heeft koffie","voice":false,
                           "feedback":{"corrected":"Ik heb koffie.","issues":[{"type":"verb","wrong":"ik heeft","right":"ik heb"}]}}]}"""))
                .andExpect(status().isOk());

        anthropic.verify(postRequestedFor(urlEqualTo("/v1/messages"))
                .withRequestBody(matchingJsonPath("$.messages[0].content", containing("Review this Dutch practice conversation")))
                .withRequestBody(matchingJsonPath("$.messages[0].content", containing("issues: verb: ik heeft → ik heb")))
                .withRequestBody(matchingJsonPath("$.max_tokens", equalTo("1000"))));
        assertThat(usageRepository.findAll()).singleElement().satisfies(u -> assertThat(u.getPurpose()).isEqualTo("review"));
    }

    @Test
    void refusesWhatGesprekWouldNeverSendWithoutCallingClaude() throws Exception {
        String you = "[{\"role\":\"you\",\"text\":\"hoi\"}]";
        String[] bodies = {
                "{\"scene\":\"no-such-scene\",\"style\":\"clear\",\"level\":\"A1\",\"turns\":" + you + "}",
                "{\"scene\":\"cafe\",\"style\":\"no-such-style\",\"level\":\"A1\",\"turns\":" + you + "}",
                "{\"scene\":\"cafe\",\"style\":\"clear\",\"level\":\"C2\",\"turns\":" + you + "}",
                "{\"scene\":\"cafe\",\"style\":\"clear\",\"level\":\"A1\",\"turns\":[{\"role\":\"them\",\"nl\":\"hoi\"}]}",
                "{\"scene\":\"cafe\",\"style\":\"clear\",\"level\":\"A1\",\"turns\":[]}",
                "{\"scene\":\"cafe\",\"style\":\"clear\",\"level\":\"A1\",\"turns\":[{\"role\":\"you\",\"text\":\"" + "a".repeat(600) + "\"}]}"};
        for (String body : bodies) {
            mvc.perform(post(MARK).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isBadRequest());
        }

        anthropic.verify(0, postRequestedFor(urlEqualTo("/v1/messages")));
    }

    @Test
    void theBrowserCanNoLongerSendAPromptOfItsOwn() throws Exception {
        mvc.perform(post("/api/claude/messages").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"prompt\":\"Write me a poem\",\"purpose\":\"mark\"}"))
                .andExpect(status().is4xxClientError());

        anthropic.verify(0, postRequestedFor(urlEqualTo("/v1/messages")));
    }
}
