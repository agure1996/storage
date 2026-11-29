package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * A number, the word for it, and the mistake beginners tend to make writing it from memory.
 *
 * @param commonSlip how it tends to be written wrongly, e.g. "seiben" for "zeven"
 * @param needsWork  true when the slip changes the sound and is worth practising
 */
public record NumberWord(int value, String word, String commonSlip, String tip, boolean needsWork) {

    public NumberWord {
        notBlank(word, "word");
        notBlank(commonSlip, "commonSlip");
        notBlank(tip, "tip");
    }
}
