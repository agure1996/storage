package dev.wordnomad.api.claude.conversation;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import dev.wordnomad.api.content.ConversationGuide;
import dev.wordnomad.api.content.ConversationScene;
import dev.wordnomad.api.content.SpeechProfile;
import dev.wordnomad.api.content.TalkStyle;
import dev.wordnomad.api.content.WordBankEntry;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.DynamicTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestFactory;

/**
 * Gesprek's prompts, built on the server, are exactly what the web app used to build: the reference prompts in
 * {@code conversation/reference-prompts.json} were recorded from the old TypeScript code (Dutch and Arabic, typed and
 * spoken, a style switch, a long history, a dialect profile, Arabizi, two reviews and the word-bank hints) with the
 * real course content. A difference here changes how Gesprek marks, so it should be a deliberate one.
 */
class ConversationPromptsTest {

    private static final ObjectMapper JSON = new ObjectMapper();
    private static final Map<String, ConversationGuide> GUIDES = Map.of("nl-NL", guide("nl-NL"), "ar-SA", guide("ar-SA"));
    private static final Map<String, List<WordBankEntry>> BANKS = Map.of("nl-NL", bank("nl-NL"), "ar-SA", bank("ar-SA"));

    @TestFactory
    Stream<DynamicTest> markingPromptsMatchTheReference() {
        return cases("marks").map(c -> DynamicTest.dynamicTest(c.path("name").asText(), () -> {
            ConversationGuide guide = GUIDES.get(c.path("lang").asText());
            ConversationScene scene = scene(guide, c.path("scene").asText());
            TalkStyle style = guide.styles().stream().filter(s -> s.id().equals(c.path("style").asText())).findFirst().orElseThrow();
            SpeechProfile profile = style.dialect() == null ? null
                    : guide.profiles().stream().filter(p -> p.dialect().equals(style.dialect())).findFirst().orElse(null);
            List<ChatTurn> turns = turns(c.path("turns"));
            List<String> hints = WordBankHints.of(turns.get(turns.size() - 1).text(), BANKS.get(c.path("lang").asText()));

            String prompt = ConversationPrompts.mark(turns, scene, style, c.path("level").asText(), guide.learnerFocus(), hints,
                    PromptLanguage.forCode(c.path("lang").asText()), profile);

            assertThat(prompt).isEqualTo(c.path("expected").asText());
        }));
    }

    @TestFactory
    Stream<DynamicTest> reviewPromptsMatchTheReference() {
        return cases("reviews").map(c -> DynamicTest.dynamicTest(c.path("name").asText(), () -> {
            ConversationScene scene = scene(GUIDES.get(c.path("lang").asText()), c.path("scene").asText());

            String prompt = ConversationPrompts.review(turns(c.path("turns")), scene, PromptLanguage.forCode(c.path("lang").asText()));

            assertThat(prompt).isEqualTo(c.path("expected").asText());
        }));
    }

    @TestFactory
    Stream<DynamicTest> wordBankHintsMatchTheReference() {
        return cases("hints").map(c -> DynamicTest.dynamicTest(c.path("text").asText(), () -> {
            List<String> expected = new ArrayList<>();
            c.path("expected").forEach(h -> expected.add(h.asText()));

            assertThat(WordBankHints.of(c.path("text").asText(), BANKS.get(c.path("lang").asText()))).isEqualTo(expected);
        }));
    }

    @Test
    void aLearnerCannotFillInAPlaceholderWithTheirOwnText() {
        assertThat(ConversationPrompts.fill("A {{a}} and {{b}}", Map.of("a", "{{b}}", "b", "x"))).isEqualTo("A {{b}} and x");
    }

    @Test
    void oneLetterAwayMeansOneEdit() {
        assertThat(WordBankHints.withinOneEdit("koffei", "koffie")).isTrue();   // two neighbours swapped
        assertThat(WordBankHints.withinOneEdit("mekl", "melk")).isTrue();
        assertThat(WordBankHints.withinOneEdit("huis", "huizen")).isFalse();
        assertThat(WordBankHints.withinOneEdit("fiets", "fiets")).isTrue();
    }

    private static Stream<JsonNode> cases(String kind) {
        try (InputStream in = ConversationPromptsTest.class.getResourceAsStream("/conversation/reference-prompts.json")) {
            List<JsonNode> list = new ArrayList<>();
            JSON.readTree(in).path(kind).forEach(list::add);
            assertThat(list).isNotEmpty();
            return list.stream();
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private static List<ChatTurn> turns(JsonNode array) {
        List<ChatTurn> turns = new ArrayList<>();
        for (JsonNode t : array) {
            if (!"you".equals(t.path("role").asText())) {
                turns.add(ChatTurn.partner(t.path("nl").asText(), t.hasNonNull("style") ? t.path("style").asText() : null));
                continue;
            }
            List<String> alts = new ArrayList<>();
            t.path("alts").forEach(a -> alts.add(a.asText()));
            ChatTurn.Feedback feedback = null;
            if (t.has("fb")) {
                List<ChatTurn.Issue> issues = new ArrayList<>();
                t.path("fb").path("issues").forEach(i -> issues.add(new ChatTurn.Issue(i.path("type").asText(), i.path("wrong").asText(), i.path("right").asText())));
                feedback = new ChatTurn.Feedback(t.path("fb").path("corrected").asText(), issues);
            }
            turns.add(ChatTurn.learner(t.path("text").asText(), t.path("voice").asBoolean(), alts, feedback));
        }
        return turns;
    }

    private static ConversationScene scene(ConversationGuide guide, String id) {
        return guide.scenes().stream().filter(s -> s.id().equals(id)).findFirst().orElseThrow();
    }

    private static ConversationGuide guide(String lang) {
        return read("/content/" + lang + "/en-GB/conversation.json", ConversationGuide.class);
    }

    private static List<WordBankEntry> bank(String lang) {
        return Arrays.asList(read("/content/" + lang + "/en-GB/word-bank.json", WordBankEntry[].class));
    }

    private static <T> T read(String resource, Class<T> type) {
        try (InputStream in = ConversationPromptsTest.class.getResourceAsStream(resource)) {
            return JSON.readValue(in, type);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }
}
