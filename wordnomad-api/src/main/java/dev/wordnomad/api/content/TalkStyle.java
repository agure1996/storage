package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;
import static dev.wordnomad.api.content.ContentChecks.nullOrText;

/**
 * How the conversation partner talks.
 *
 * @param rule           the speaking-style instruction for the partner, written for the prompt
 * @param naturalVersion added to the "natural" correction's instruction (", in relaxed everyday spoken style");
 *                       empty for textbook style
 * @param asksEveryTurn  true when the partner ends every reply with a question (easiest to follow)
 * @param dialect        the locale of the dialect spoken in this style (Arabic: "ar-AE" for Khaleeji, "ar-EG" for
 *                       Egyptian), so the partner is heard in a voice of that dialect; null for the standard language
 */
public record TalkStyle(String id, String label, String note, String rule, String naturalVersion, boolean asksEveryTurn,
                        String dialect) {

    public TalkStyle {
        notBlank(id, "id");
        notBlank(label, "label");
        notBlank(note, "note");
        notBlank(rule, "rule");
        naturalVersion = naturalVersion == null ? "" : naturalVersion;
        nullOrText(dialect, "dialect");
    }
}
