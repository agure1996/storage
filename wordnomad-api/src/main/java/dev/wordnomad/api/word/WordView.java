package dev.wordnomad.api.word;

import java.time.Instant;

/** A word as of a moment in time, including its faded score. The API layer maps this to {@code WordDto}. */
public record WordView(
        String id,
        String text,
        String translation,
        double currentScore,
        WordBand band,
        Instant lastUsedAt,
        int correctCount,
        int wrongCount,
        String note) {

    public static WordView of(WordProgress word, Instant now) {
        double current = word.currentScore(now);
        return new WordView(word.getId(), word.getText(), word.getTranslation(),
                Math.round(current * 10) / 10.0, WordBand.of(current), word.getLastUsedAt(),
                word.getCorrectCount(), word.getWrongCount(), word.getNote());
    }
}
