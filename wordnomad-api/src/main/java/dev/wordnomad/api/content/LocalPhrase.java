package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;
import static dev.wordnomad.api.content.ContentChecks.nullOrText;

/**
 * Something locals really say, with what it means and when it fits.
 *
 * @param text                 as said in the dialect, e.g. {@code صباح الخير}
 * @param transliteration      how it sounds in Latin letters
 * @param meaning              in the source language
 * @param reply                the answer locals expect, for a greeting or set phrase (صباح الخير → صباح النور); or null
 * @param replyTransliteration how {@code reply} sounds, or null
 * @param note                 when to say it, or a habit to know (in the source language); or null
 */
public record LocalPhrase(String text, String transliteration, String meaning, String reply, String replyTransliteration, String note) {

    public LocalPhrase {
        notBlank(text, "text");
        notBlank(transliteration, "transliteration");
        notBlank(meaning, "meaning");
        nullOrText(reply, "reply");
        nullOrText(replyTransliteration, "replyTransliteration");
        nullOrText(note, "note");
        if ((reply == null) != (replyTransliteration == null)) {
            throw new IllegalArgumentException("reply and replyTransliteration go together: " + text);
        }
    }
}
