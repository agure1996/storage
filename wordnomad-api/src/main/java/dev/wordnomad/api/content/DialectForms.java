package dev.wordnomad.api.content;

import java.util.Map;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * A further dialect's forms, laid over a pair's content. The content files carry the standard text and the default
 * dialect (Arabic: MSA and Khaleeji); a further dialect (Egyptian) lives in its own file,
 * {@code content/{target}/{source}/dialects/{locale}.json}, keyed by the standard text it replaces the dialect of.
 * <p>
 * A text with no entry is said the same as the standard text in that dialect, so its {@code dialect} becomes null.
 *
 * @param words     word-bank words, keyed by {@link WordBankEntry#text()}
 * @param sentences example sentences, keyed by {@link ExampleSentence#text()}
 * @param lines     dialogue lines, keyed by {@link DialogueLine#text()}
 */
public record DialectForms(Map<String, Form> words, Map<String, Form> sentences, Map<String, Form> lines) {

    public DialectForms {
        words = words == null ? Map.of() : Map.copyOf(words);
        sentences = sentences == null ? Map.of() : Map.copyOf(sentences);
        lines = lines == null ? Map.of() : Map.copyOf(lines);
    }

    /**
     * One text in the dialect.
     *
     * @param text            as written in the dialect, e.g. {@code إِزَّيَّك}
     * @param transliteration how it sounds in Latin letters, e.g. {@code izzayyak}
     */
    public record Form(String text, String transliteration) {

        public Form {
            notBlank(text, "text");
            notBlank(transliteration, "transliteration");
        }
    }

    public WordBankEntry applyTo(WordBankEntry entry) {
        Form form = words.get(entry.text());
        return new WordBankEntry(entry.rank(), entry.text(), entry.translation(), entry.article(), entry.transliteration(),
                form == null ? null : form.text(), form == null ? null : form.transliteration());
    }

    public ExampleSentence applyTo(ExampleSentence sentence) {
        Form form = sentences.get(sentence.text());
        return new ExampleSentence(sentence.word(), sentence.text(), sentence.translation(), sentence.transliteration(),
                form == null ? null : form.text(), form == null ? null : form.transliteration());
    }

    public Dialogue applyTo(Dialogue dialogue) {
        return new Dialogue(dialogue.id(), dialogue.level(), dialogue.title(), dialogue.translation(), dialogue.speakers(),
                dialogue.lines().stream().map(this::applyTo).toList(), dialogue.questions());
    }

    private DialogueLine applyTo(DialogueLine line) {
        Form form = lines.get(line.text());
        return new DialogueLine(line.speaker(), line.text(), line.translation(), line.transliteration(),
                form == null ? null : form.text(), form == null ? null : form.transliteration());
    }
}
