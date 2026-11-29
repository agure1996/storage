package dev.wordnomad.api.content.api;

import static dev.wordnomad.api.support.Fixtures.PAIR;
import static dev.wordnomad.api.support.Fixtures.PAIR_URL;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.wordnomad.api.content.Article;
import dev.wordnomad.api.content.ConjugationRow;
import dev.wordnomad.api.content.ContentFile;
import dev.wordnomad.api.content.ContentNotFoundException;
import dev.wordnomad.api.content.ConversationGuide;
import dev.wordnomad.api.content.ConversationScene;
import dev.wordnomad.api.content.CourseContentService;
import dev.wordnomad.api.content.Dialogue;
import dev.wordnomad.api.content.DialogueLevel;
import dev.wordnomad.api.content.DialogueLine;
import dev.wordnomad.api.content.DialogueQuestion;
import dev.wordnomad.api.content.ListeningDrills;
import dev.wordnomad.api.content.LocalPhrase;
import dev.wordnomad.api.content.ProfileSection;
import dev.wordnomad.api.content.SpeechProfile;
import dev.wordnomad.api.content.NumberWord;
import dev.wordnomad.api.content.PronunciationGuide;
import dev.wordnomad.api.content.SentencePart;
import dev.wordnomad.api.content.SentenceRole;
import dev.wordnomad.api.content.Speaker;
import dev.wordnomad.api.content.TalkStyle;
import dev.wordnomad.api.content.Tense;
import dev.wordnomad.api.content.Verb;
import dev.wordnomad.api.content.VerbTense;
import dev.wordnomad.api.content.Voice;
import dev.wordnomad.api.content.VowelGroup;
import dev.wordnomad.api.content.VowelPair;
import dev.wordnomad.api.content.VowelSound;
import dev.wordnomad.api.content.WordBankEntry;
import dev.wordnomad.api.content.WordOrderExample;
import dev.wordnomad.api.content.WordOrderGuide;
import dev.wordnomad.api.content.WordOrderRule;
import dev.wordnomad.api.content.WordOrderTask;
import dev.wordnomad.api.language.LanguagePair;
import dev.wordnomad.api.support.TestLanguages;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** The HTTP layer of course content: JSON shape, caching headers, and language-pair errors. */
@WebMvcTest(ContentController.class)
@Import(TestLanguages.class)
class ContentControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    CourseContentService content;

    @Test
    void wordBankHasRankArticleAndAskToRevalidate() throws Exception {
        when(content.wordBank(PAIR)).thenReturn(List.of(new WordBankEntry(1, "fiets", "bike", Article.DE, null, null, null)));

        mvc.perform(get(PAIR_URL + "/content/word-bank"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-cache"))
                .andExpect(header().exists("ETag"))
                .andExpect(jsonPath("$.entries[0].rank").value(1))
                .andExpect(jsonPath("$.entries[0].text").value("fiets"))
                .andExpect(jsonPath("$.entries[0].article").value("DE"));
    }

    @Test
    void aFurtherDialectIsAskedForByLocaleAndTheDefaultNeedsNone() throws Exception {
        LanguagePair arabic = LanguagePair.of("en-GB", "ar-SA");
        when(content.wordBank(arabic)).thenReturn(List.of(new WordBankEntry(1, "مَاذَا", "what", Article.NONE, "mādhā", "وِشْ", "wish")));
        when(content.wordBank(arabic, "ar-EG")).thenReturn(List.of(new WordBankEntry(1, "مَاذَا", "what", Article.NONE, "mādhā", "إِيه", "ēh")));

        mvc.perform(get("/api/pairs/en-GB/ar-SA/content/word-bank")).andExpect(jsonPath("$.entries[0].dialect").value("وِشْ"));
        mvc.perform(get("/api/pairs/en-GB/ar-SA/content/word-bank?dialect=ar-AE")).andExpect(jsonPath("$.entries[0].dialect").value("وِشْ"));
        mvc.perform(get("/api/pairs/en-GB/ar-SA/content/word-bank?dialect=ar-EG"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entries[0].dialect").value("إِيه"))
                .andExpect(jsonPath("$.entries[0].dialectTransliteration").value("ēh"));
    }

    @Test
    void aDialectTheLanguageIsNotTaughtWithIsABadRequest() throws Exception {
        mvc.perform(get("/api/pairs/en-GB/ar-SA/content/sentences?dialect=ar-MA"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("ar-MA")));
        mvc.perform(get(PAIR_URL + "/content/dialogues?dialect=ar-EG")).andExpect(status().isBadRequest());
        mvc.perform(get(PAIR_URL + "/content/dialogues?dialect=egyptian")).andExpect(status().isBadRequest());
    }

    @Test
    void dialogueKeepsSpeakersLinesAndQuestions() throws Exception {
        when(content.dialogues(PAIR)).thenReturn(List.of(new Dialogue("a0-kennis", DialogueLevel.A0, "Kennismaken", "Meeting someone",
                List.of(new Speaker("Lisa", Voice.FEMALE), new Speaker("Tom", Voice.MALE)),
                List.of(new DialogueLine(0, "Hallo!", "Hello!", null, null, null)),
                List.of(new DialogueQuestion("Who says hello?", List.of("Lisa", "Tom"), 0)))));

        mvc.perform(get(PAIR_URL + "/content/dialogues"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dialogues[0].level").value("A0"))
                .andExpect(jsonPath("$.dialogues[0].speakers[1].voice").value("MALE"))
                .andExpect(jsonPath("$.dialogues[0].lines[0].speaker").value(0))
                .andExpect(jsonPath("$.dialogues[0].questions[0].answer").value(0));
    }

    @Test
    void pronunciationGuideKeepsVerbOrderAndLeavesOutMissingExamples() throws Exception {
        when(content.pronunciation(PAIR)).thenReturn(new PronunciationGuide(
                List.of("Waar werk je?"),
                List.of(new Verb("zijn", "to be", true), new Verb("werken", "to work", false)),
                List.of(new VerbTense(Tense.PRESENT, "Learn zijn by heart.", List.of(new ConjugationRow("jij / je", "jij", "you", List.of("bent", "werkt"))))),
                List.of(new VowelGroup("Not Dutch spellings", List.of(new VowelSound("ae", "Only in old names", null, null, null))))));

        mvc.perform(get(PAIR_URL + "/content/pronunciation"))
                .andExpect(status().isOk())
                .andExpect(header().exists("ETag"))
                .andExpect(jsonPath("$.phrases[0]").value("Waar werk je?"))
                .andExpect(jsonPath("$.verbs[1].irregular").value(false))
                .andExpect(jsonPath("$.tenses[0].tense").value("PRESENT"))
                .andExpect(jsonPath("$.tenses[0].rows[0].forms[1]").value("werkt"))
                .andExpect(jsonPath("$.vowelGroups[0].sounds[0].example").doesNotExist());
    }

    @Test
    void listeningDrillsKeepRolesAndTaskOrder() throws Exception {
        when(content.listening(PAIR)).thenReturn(new ListeningDrills(
                List.of(new VowelPair("man", "maan", "man / moon")),
                List.of(new NumberWord(7, "zeven", "seiben", "v, not b.", true)),
                new WordOrderGuide(
                        List.of(new WordOrderRule("The verb is in slot 2.", "Not word 2.")),
                        List.of(new WordOrderExample("Normal", "I live here.", List.of(new SentencePart("Ik", SentenceRole.SUBJECT),
                                new SentencePart("woon", SentenceRole.VERB), new SentencePart("hier.", SentenceRole.REST)))),
                        List.of(new WordOrderTask("Now I live here.", List.of("Nu", "woon", "ik", "hier."))))));

        mvc.perform(get(PAIR_URL + "/content/listening"))
                .andExpect(status().isOk())
                .andExpect(header().exists("ETag"))
                .andExpect(jsonPath("$.vowelPairs[0].longWord").value("maan"))
                .andExpect(jsonPath("$.numbers[0].needsWork").value(true))
                .andExpect(jsonPath("$.wordOrder.examples[0].parts[1].role").value("VERB"))
                .andExpect(jsonPath("$.wordOrder.tasks[0].words[1]").value("woon"));
    }

    @Test
    void conversationGuideHasScenesStylesAndFocus() throws Exception {
        when(content.conversation(PAIR)).thenReturn(new ConversationGuide(
                List.of(new ConversationScene("cafe", "Café", "Sanne", Voice.FEMALE, "Delft", "Order a drink.", "Sanne, a waiter.",
                        "Wat wilt u drinken?", "What would you like to drink?", null)),
                List.of(new TalkStyle("clear", "Textbook", "Clear Dutch.", "Speak clearly.", null, true, null)),
                "de vs het",
                List.of(new SpeechProfile("ar-EG", "Warm and quick.", List.of("Greet back with more."),
                        List.of(new ProfileSection("greetings", "Greetings", List.of(
                                new LocalPhrase("صباح الخير", "ṣabāḥ il-khēr", "Good morning", "صباح النور", "ṣabāḥ in-nūr", null))))))));

        mvc.perform(get(PAIR_URL + "/content/conversation"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.scenes[0].partnerVoice").value("FEMALE"))
                .andExpect(jsonPath("$.scenes[0].openingLine").value("Wat wilt u drinken?"))
                .andExpect(jsonPath("$.styles[0].naturalVersion").value(""))
                .andExpect(jsonPath("$.styles[0].asksEveryTurn").value(true))
                .andExpect(jsonPath("$.learnerFocus").value("de vs het"))
                .andExpect(jsonPath("$.profiles[0].dialect").value("ar-EG"))
                .andExpect(jsonPath("$.profiles[0].sections[0].phrases[0].reply").value("صباح النور"))
                .andExpect(jsonPath("$.profiles[0].sections[0].phrases[0].note").doesNotExist());
    }

    @Test
    void unsupportedPairIs404AndBadCodeIs400() throws Exception {
        mvc.perform(get("/api/pairs/en-GB/ja-JP/content/word-bank")).andExpect(status().isNotFound());
        mvc.perform(get("/api/pairs/english/nl-NL/content/word-bank")).andExpect(status().isBadRequest());
    }

    @Test
    void missingContentIs404WithAReadableMessage() throws Exception {
        when(content.sentences(PAIR)).thenThrow(new ContentNotFoundException(PAIR, ContentFile.SENTENCES));

        mvc.perform(get(PAIR_URL + "/content/sentences"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("No example sentences for en-GB → nl-NL yet."));
    }
}
