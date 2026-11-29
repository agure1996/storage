package dev.wordnomad.api.content;

/** The content files a pair can have, and the name of each on the classpath. */
public enum ContentFile {
    WORD_BANK("word-bank.json", "word bank"),
    SENTENCES("sentences.json", "example sentences"),
    DIALOGUES("dialogues.json", "listening dialogues"),
    PRONUNCIATION("pronunciation.json", "pronunciation guide"),
    LISTENING("listening.json", "listening drills"),
    CONVERSATION("conversation.json", "conversation scenes"),
    /** A folder rather than a file: one {@code <locale>.json} per further dialect (see {@link DialectForms}). */
    DIALECT_FORMS("dialects", "dialect forms");

    private final String fileName;
    private final String description;

    ContentFile(String fileName, String description) {
        this.fileName = fileName;
        this.description = description;
    }

    public String fileName() {
        return fileName;
    }

    /** For messages, e.g. "No word bank for en-GB → nl-NL yet." */
    public String description() {
        return description;
    }
}
