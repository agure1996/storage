package dev.wordnomad.api.word;

import dev.wordnomad.api.language.LanguagePair;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.time.Instant;

/** A word you have practised in one language pair, with its memory score. */
@Entity
@Table(name = "word_progress")
@IdClass(WordProgressId.class)
public class WordProgress {

    @Id
    @Column(name = "source_language")
    private String sourceLanguage;

    @Id
    @Column(name = "target_language")
    private String targetLanguage;

    @Id
    private String id;

    /** The word in the target language, e.g. "de fiets". */
    @Column(name = "target_text", nullable = false)
    private String text;

    /** The word in the source language, e.g. "bike". */
    private String translation;

    /** Score at {@link #lastUsedAt}. Use {@link #currentScore(Instant)} for the faded value. */
    @Column(nullable = false)
    private double score;

    @Column(name = "last_used_at", nullable = false)
    private Instant lastUsedAt;

    @Column(name = "correct_count", nullable = false)
    private int correctCount;

    @Column(name = "wrong_count", nullable = false)
    private int wrongCount;

    private String note;

    protected WordProgress() {
        // for JPA
    }

    public WordProgress(LanguagePair pair, String id, String text, String translation, double score, Instant lastUsedAt) {
        this.sourceLanguage = pair.source().value();
        this.targetLanguage = pair.target().value();
        this.id = id;
        this.text = text;
        this.translation = translation;
        this.score = score;
        this.lastUsedAt = lastUsedAt;
    }

    /** A word seen for the first time, answered right or wrong. */
    public static WordProgress firstAnswer(LanguagePair pair, String id, String text, String translation,
                                           boolean correct, Instant now) {
        WordProgress word = new WordProgress(pair, id, text, translation, WordScoring.firstScore(correct), now);
        word.countAnswer(correct);
        return word;
    }

    /** A word added by hand, before any practice. */
    public static WordProgress added(LanguagePair pair, String id, String text, String translation, Instant now) {
        return new WordProgress(pair, id, text, translation, WordScoring.ADDED_SCORE, now);
    }

    /** Corrects how the word is written or what it means. Its score and history are kept. */
    public void rename(String text, String translation) {
        this.text = text;
        this.translation = translation;
    }

    public double currentScore(Instant now) {
        return WordScoring.currentScore(score, lastUsedAt, now);
    }

    public void recordAnswer(boolean correct, Instant now) {
        this.score = WordScoring.afterAnswer(currentScore(now), correct);
        this.lastUsedAt = now;
        countAnswer(correct);
    }

    private void countAnswer(boolean correct) {
        if (correct) {
            correctCount++;
        } else {
            wrongCount++;
        }
    }

    public LanguagePair getPair() { return LanguagePair.of(sourceLanguage, targetLanguage); }
    public String getId() { return id; }
    public String getText() { return text; }
    public String getTranslation() { return translation; }
    public double getScore() { return score; }
    public Instant getLastUsedAt() { return lastUsedAt; }
    public int getCorrectCount() { return correctCount; }
    public int getWrongCount() { return wrongCount; }
    public String getNote() { return note; }
}
