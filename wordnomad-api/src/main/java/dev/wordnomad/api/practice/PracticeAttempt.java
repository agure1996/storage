package dev.wordnomad.api.practice;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import dev.wordnomad.api.language.LanguagePair;
import java.time.Instant;

/** One answer given in an exercise, in one language pair: right or wrong, and when. */
@Entity
@Table(name = "practice_attempt")
public class PracticeAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "source_language", nullable = false)
    private String sourceLanguage;

    @Column(name = "target_language", nullable = false)
    private String targetLanguage;

    @Enumerated(EnumType.STRING)
    @Column(name = "practice_mode", nullable = false)
    private PracticeMode mode;

    @Enumerated(EnumType.STRING)
    @Column(name = "content_level", nullable = false)
    private ContentLevel level;

    @Column(nullable = false)
    private boolean correct;

    @Column(name = "attempted_at", nullable = false)
    private Instant attemptedAt;

    protected PracticeAttempt() {
        // for JPA
    }

    public PracticeAttempt(LanguagePair pair, PracticeMode mode, ContentLevel level, boolean correct, Instant attemptedAt) {
        this.sourceLanguage = pair.source().value();
        this.targetLanguage = pair.target().value();
        this.mode = mode;
        this.level = level;
        this.correct = correct;
        this.attemptedAt = attemptedAt;
    }

    public Long getId() { return id; }
    public LanguagePair getPair() { return LanguagePair.of(sourceLanguage, targetLanguage); }
    public PracticeMode getMode() { return mode; }
    public ContentLevel getLevel() { return level; }
    public boolean isCorrect() { return correct; }
    public Instant getAttemptedAt() { return attemptedAt; }
}
