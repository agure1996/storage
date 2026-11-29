package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * One vowel spelling and how it sounds.
 *
 * @param example a real word with the sound, because a letter on its own is read as its alphabet name;
 *                null when there is none (a spelling that doesn't exist)
 * @param meaning the example's meaning, null with no example
 * @param anchor  a word in the learner's own language with a similar sound ("hut" for Dutch a), played before the
 *                example so the two can be compared; null when the learner's language has no close match
 */
public record VowelSound(String spelling, String soundsLike, String example, String meaning, String anchor) {

    public VowelSound {
        notBlank(spelling, "spelling");
        notBlank(soundsLike, "soundsLike");
        if (example != null && example.isBlank()) {
            throw new IllegalArgumentException("example must be null or a word, not empty (" + spelling + ")");
        }
        if (anchor != null && anchor.isBlank()) {
            throw new IllegalArgumentException("anchor must be null or a word, not empty (" + spelling + ")");
        }
    }
}
