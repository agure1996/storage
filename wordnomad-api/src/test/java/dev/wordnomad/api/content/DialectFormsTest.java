package dev.wordnomad.api.content;

import dev.wordnomad.api.content.DialectForms.Form;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** A further dialect's forms replace the default dialect's; a text it says like the standard has none. */
class DialectFormsTest {

    private final DialectForms egyptian = new DialectForms(
            Map.of("مَاذَا", new Form("إِيه", "ēh")),
            Map.of("مَاذَا تُرِيدُ؟", new Form("عَايِز إِيه؟", "ʿāyiz ēh?")),
            Map.of("كَيْفَ حَالُكَ؟", new Form("إِزَّيَّك؟", "izzayyak?")));

    @Test
    void replacesTheDialectFormsOfWordsSentencesAndLines() {
        WordBankEntry word = egyptian.applyTo(new WordBankEntry(1, "مَاذَا", "what", Article.NONE, "mādhā", "وِشْ", "wish"));
        assertThat(word.dialect()).isEqualTo("إِيه");
        assertThat(word.dialectTransliteration()).isEqualTo("ēh");
        assertThat(word.text()).isEqualTo("مَاذَا");

        ExampleSentence sentence = egyptian.applyTo(new ExampleSentence("مَاذَا", "مَاذَا تُرِيدُ؟", "What do you want?", null, "وِشْ تَبِي؟", "wish tabi?"));
        assertThat(sentence.dialect()).isEqualTo("عَايِز إِيه؟");

        Dialogue dialogue = egyptian.applyTo(new Dialogue("a0-hello", DialogueLevel.A0, "مَرْحَبًا", "Hello",
                List.of(new Speaker("Layla", Voice.FEMALE), new Speaker("Omar", Voice.MALE)),
                List.of(new DialogueLine(0, "كَيْفَ حَالُكَ؟", "How are you?", null, "شْلُونَك؟", "shlōnak?"),
                        new DialogueLine(1, "بِخَيْر", "Fine", null, "زَيْن", "zēn")),
                List.of()));
        assertThat(dialogue.lines()).extracting(DialogueLine::dialect).containsExactly("إِزَّيَّك؟", null);
    }

    @Test
    void aFormNeedsTextAndTransliteration() {
        assertThatThrownBy(() -> new Form("إِيه", " ")).isInstanceOf(IllegalArgumentException.class);
    }
}
