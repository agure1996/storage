package dev.wordnomad.api.content;

import static dev.wordnomad.api.support.Fixtures.PAIR;
import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.wordnomad.api.language.LanguagePair;
import java.util.HashSet;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.DefaultResourceLoader;

/**
 * Checks the real content files in src/main/resources/content, so a mistake made while editing them
 * (a typo in a field name, a missing translation, a wrong answer index) fails the build, not the app.
 */
class CourseContentFilesTest {

    private final CourseContentSource source = new ClasspathCourseContentSource(new DefaultResourceLoader(), new ObjectMapper());

    @Test
    void wordBankIsRankedOneToNWithoutDuplicates() {
        List<WordBankEntry> words = source.readList(PAIR, ContentFile.WORD_BANK, WordBankEntry.class);

        assertThat(words).hasSizeGreaterThanOrEqualTo(1000);
        assertThat(words).extracting(WordBankEntry::rank)
                .containsExactlyElementsOf(IntStream.rangeClosed(1, words.size()).boxed().toList());
        assertThat(new HashSet<>(words.stream().map(WordBankEntry::text).toList())).hasSameSizeAs(words);
        assertThat(words).anySatisfy(w -> assertThat(w.article()).isEqualTo(Article.HET));
    }

    @Test
    void everySentenceIsComplete() {
        List<ExampleSentence> sentences = source.readList(PAIR, ContentFile.SENTENCES, ExampleSentence.class);

        assertThat(sentences).isNotEmpty();
        assertThat(sentences).allSatisfy(s -> assertThat(s.text()).as("sentence for %s", s.word()).matches(".*[.?!]"));
    }

    @Test
    void dialoguesHaveUniqueIdsAndAnswerableQuestions() {
        List<Dialogue> dialogues = source.readList(PAIR, ContentFile.DIALOGUES, Dialogue.class);

        assertThat(dialogues).isNotEmpty();
        assertThat(new HashSet<>(dialogues.stream().map(Dialogue::id).toList())).hasSameSizeAs(dialogues);
        assertThat(dialogues).allSatisfy(d -> assertThat(d.questions()).isNotEmpty());
        assertThat(dialogues).extracting(Dialogue::level).contains(DialogueLevel.A0, DialogueLevel.A1, DialogueLevel.A2);
    }

    @Test
    void pronunciationGuideHasBothTensesAndAWordForEverySound() {
        PronunciationGuide guide = source.readOne(PAIR, ContentFile.PRONUNCIATION, PronunciationGuide.class);

        assertThat(guide.phrases()).isNotEmpty();
        assertThat(guide.tenses()).extracting(VerbTense::tense).containsExactly(Tense.PRESENT, Tense.PAST);
        assertThat(guide.vowelGroups()).flatExtracting(VowelGroup::sounds)
                .filteredOn(sound -> sound.example() != null)
                .hasSizeGreaterThan(20)
                .allSatisfy(sound -> assertThat(sound.meaning()).as("meaning of %s", sound.example()).isNotBlank());
        assertThat(guide.vowelGroups()).flatExtracting(VowelGroup::sounds)
                .filteredOn(sound -> sound.anchor() != null)
                .as("the listening page's vowel cheat sheet compares these")
                .hasSizeGreaterThanOrEqualTo(14)
                .allSatisfy(sound -> assertThat(sound.example()).as("example for anchor %s", sound.anchor()).isNotNull());
    }

    @Test
    void conversationGuideHasTheScenesTheFakeClaudeKnowsAndATextbookStyle() {
        ConversationGuide guide = source.readOne(PAIR, ContentFile.CONVERSATION, ConversationGuide.class);

        // fake-claude/mappings has one marking mapping per partner; keep the names in step.
        assertThat(guide.scenes()).extracting(ConversationScene::partner)
                .contains("Sanne", "Jeroen", "Femke", "Dokter Visser", "Lotte");
        assertThat(guide.styles()).first().satisfies(style -> {
            assertThat(style.asksEveryTurn()).isTrue();
            assertThat(style.naturalVersion()).isEmpty();
        });
    }

    @Test
    void listeningDrillsCountOneToTenAndEveryExampleHasAVerb() {
        ListeningDrills drills = source.readOne(PAIR, ContentFile.LISTENING, ListeningDrills.class);

        assertThat(drills.vowelPairs()).isNotEmpty();
        assertThat(drills.numbers()).extracting(NumberWord::value)
                .containsExactlyElementsOf(IntStream.rangeClosed(1, 10).boxed().toList());
        assertThat(drills.wordOrder().rules()).isNotEmpty();
        assertThat(drills.wordOrder().examples()).allSatisfy(example -> assertThat(example.parts())
                .as(example.title()).extracting(SentencePart::role).contains(SentenceRole.VERB));
        assertThat(drills.wordOrder().tasks()).isNotEmpty();
    }

    private static final LanguagePair ARABIC = LanguagePair.of("en-GB", "ar-SA");

    @Test
    void arabicWordsHaveTransliterationAndKhaleejiComesWithItsOwn() {
        List<WordBankEntry> words = source.readList(ARABIC, ContentFile.WORD_BANK, WordBankEntry.class);

        // Enough to climb the ladder: A2 needs 850 known words, so the bank needs room above that.
        assertThat(words).hasSizeGreaterThanOrEqualTo(900);
        assertThat(words).extracting(WordBankEntry::rank)
                .containsExactlyElementsOf(IntStream.rangeClosed(1, words.size()).boxed().toList());
        assertThat(new HashSet<>(words.stream().map(WordBankEntry::text).toList())).hasSameSizeAs(words);
        assertThat(words).allSatisfy(w -> {
            assertThat(w.transliteration()).as("transliteration of %s", w.translation()).isNotBlank();
            assertThat(w.dialect() == null).as("dialect and its transliteration go together: %s", w.translation())
                    .isEqualTo(w.dialectTransliteration() == null);
        });
        assertThat(words).filteredOn(w -> w.dialect() != null).hasSizeGreaterThan(40);
    }

    @Test
    void arabicDialoguesCoverEveryLevelAndEveryLineHasATransliteration() {
        List<Dialogue> dialogues = source.readList(ARABIC, ContentFile.DIALOGUES, Dialogue.class);
        List<ExampleSentence> sentences = source.readList(ARABIC, ContentFile.SENTENCES, ExampleSentence.class);

        assertThat(dialogues).extracting(Dialogue::level).contains(DialogueLevel.A0, DialogueLevel.A1, DialogueLevel.A2);
        assertThat(dialogues).flatExtracting(Dialogue::lines).allSatisfy(line -> assertThat(line.transliteration()).isNotBlank());
        assertThat(sentences).allSatisfy(s -> assertThat(s.dialect()).as(s.translation()).isNotBlank());
        // Practice and the games only use words with a sentence; every sentence's word is in the bank, once.
        List<String> bank = source.readList(ARABIC, ContentFile.WORD_BANK, WordBankEntry.class).stream().map(WordBankEntry::text).toList();
        assertThat(sentences).hasSizeGreaterThanOrEqualTo(300)
                .allSatisfy(s -> assertThat(bank).as("sentence word %s", s.word()).contains(s.word()));
        assertThat(new HashSet<>(sentences.stream().map(ExampleSentence::word).toList())).hasSameSizeAs(sentences);
    }

    @Test
    void arabicConversationOpensInArabicAndOffersStandardGulfAndEgyptianStyles() {
        ConversationGuide guide = source.readOne(ARABIC, ContentFile.CONVERSATION, ConversationGuide.class);

        assertThat(guide.scenes()).hasSizeGreaterThanOrEqualTo(5)
                .allSatisfy(scene -> assertThat(scene.openingLine()).as(scene.id()).containsPattern("\\p{IsArabic}"));
        assertThat(guide.styles()).extracting(TalkStyle::id).containsExactly("fusha", "khaleeji", "local", "masri");
        assertThat(guide.styles()).first().satisfies(style -> assertThat(style.asksEveryTurn()).isTrue());
    }

    @Test
    void egyptianFormsReplaceRealArabicTextsAndEverySentenceHasOne() {
        DialectForms egyptian = source.readDialectForms(ARABIC, "ar-EG");
        List<String> words = source.readList(ARABIC, ContentFile.WORD_BANK, WordBankEntry.class).stream().map(WordBankEntry::text).toList();
        List<String> sentences = source.readList(ARABIC, ContentFile.SENTENCES, ExampleSentence.class).stream().map(ExampleSentence::text).toList();
        List<String> lines = source.readList(ARABIC, ContentFile.DIALOGUES, Dialogue.class).stream()
                .flatMap(d -> d.lines().stream()).map(DialogueLine::text).toList();

        // keyed by the standard text: a key that isn't one (a typo, an edited sentence) would silently never show
        assertThat(words).containsAll(egyptian.words().keySet());
        assertThat(sentences).containsAll(egyptian.sentences().keySet());
        assertThat(lines).containsAll(egyptian.lines().keySet());
        // an Egyptian form the same as the standard one belongs nowhere: leaving the text out says just that
        assertThat(egyptian.words()).allSatisfy((text, form) -> assertThat(form.text()).as(text).isNotEqualTo(text));
        assertThat(egyptian.words()).hasSizeGreaterThan(300);
        assertThat(egyptian.sentences().keySet()).containsExactlyInAnyOrderElementsOf(sentences);
        assertThat(egyptian.lines()).hasSizeGreaterThan(lines.size() / 2);
    }

    @Test
    void khaleejiAndEgyptianHaveASpeechProfileAndScenesOfTheirOwn() {
        ConversationGuide guide = source.readOne(ARABIC, ContentFile.CONVERSATION, ConversationGuide.class);

        assertThat(guide.profiles()).extracting(SpeechProfile::dialect).containsExactly("ar-AE", "ar-EG");
        assertThat(guide.profiles()).allSatisfy(profile -> {
            assertThat(profile.sections()).extracting(ProfileSection::id)
                    .contains("greetings", "address", "reactions", "blessings", "politeness", "avoid");
            assertThat(profile.sections()).flatExtracting(ProfileSection::phrases)
                    .allSatisfy(p -> assertThat(p.text()).as(p.meaning()).containsPattern("\\p{IsArabic}"));
            // every greeting comes with the reply locals expect
            assertThat(profile.sections()).filteredOn(s -> s.id().equals("greetings")).flatExtracting(ProfileSection::phrases)
                    .allSatisfy(p -> assertThat(p.reply()).as(p.text()).isNotBlank());
        });
        // every scene says where it is set, and each dialect a style speaks has scenes in it
        assertThat(guide.scenes()).allSatisfy(scene -> assertThat(scene.dialect()).as(scene.id()).isIn("ar-AE", "ar-EG"));
        assertThat(guide.styles()).filteredOn(style -> style.dialect() != null).allSatisfy(style ->
                assertThat(guide.scenes()).as(style.id()).anySatisfy(scene -> assertThat(scene.dialect()).isEqualTo(style.dialect())));
        assertThat(guide.scenes()).filteredOn(scene -> "ar-EG".equals(scene.dialect())).hasSizeGreaterThanOrEqualTo(5);
    }
}
