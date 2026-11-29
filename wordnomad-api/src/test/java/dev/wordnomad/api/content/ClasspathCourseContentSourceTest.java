package dev.wordnomad.api.content;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.wordnomad.api.language.LanguagePair;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.DefaultResourceLoader;

/** Where content files are looked for, and what happens when one is missing or broken (test files: src/test/resources/content/de-DE). */
class ClasspathCourseContentSourceTest {

    /** A pair with deliberately broken files in the test resources. */
    private static final LanguagePair GERMAN = LanguagePair.of("en-GB", "de-DE");

    private final ClasspathCourseContentSource source = new ClasspathCourseContentSource(new DefaultResourceLoader(), new ObjectMapper());

    @Test
    void looksInTargetThenSourceFolder() {
        assertThat(ClasspathCourseContentSource.location(GERMAN, ContentFile.WORD_BANK))
                .isEqualTo("classpath:content/de-DE/en-GB/word-bank.json");
    }

    @Test
    void missingFileIsNotFound() {
        assertThatThrownBy(() -> source.readList(GERMAN, ContentFile.SENTENCES, ExampleSentence.class))
                .isInstanceOf(ContentNotFoundException.class)
                .hasMessage("No example sentences for en-GB → de-DE yet.");
    }

    /**
     * A field the record doesn't have ("gender") breaks the file instead of being silently ignored.
     * Good to know: a *misspelled* required field ("translaton") is reported differently. Jackson builds a record
     * through its constructor first, so the record's own check ("translation must not be empty") fires before
     * Jackson complains about the unknown name. Either way the file is refused.
     */
    @Test
    void unknownFieldIsABrokenFile() {
        assertThatThrownBy(() -> source.readList(GERMAN, ContentFile.WORD_BANK, WordBankEntry.class))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("content/de-DE/en-GB/word-bank.json is broken")
                .hasMessageContaining("gender");
    }

    @Test
    void answerOutsideTheOptionsIsABrokenFile() {
        assertThatThrownBy(() -> source.readList(GERMAN, ContentFile.DIALOGUES, Dialogue.class))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("answer 3 is not one of the 2 options");
    }

    /** A file holding one object (not a list) is read the same way, with the same checks. */
    @Test
    void verbRowWithAMissingFormIsABrokenFile() {
        assertThatThrownBy(() -> source.readOne(GERMAN, ContentFile.PRONUNCIATION, PronunciationGuide.class))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("content/de-DE/en-GB/pronunciation.json is broken")
                .hasMessageContaining("PRESENT row \"ich\" has 1 forms for 2 verbs");
    }
}
