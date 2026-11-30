package dev.wordnomad.api.conversation;

import dev.wordnomad.api.language.LanguagePair;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

/**
 * A conversation-practice session in one language pair. The searchable facts get their own columns; the whole conversation
 * (turns, feedback, review) is kept as JSON in {@code payload} exactly as the page produced it.
 */
@Entity
@Table(name = "conversation")
public class Conversation {

    @Id
    private String id;

    @Column(name = "source_language", nullable = false)
    private String sourceLanguage;

    @Column(name = "target_language", nullable = false)
    private String targetLanguage;

    @Column(nullable = false)
    private String scene;

    @Column(name = "answer_mode", nullable = false)
    private String answerMode;

    @Column(name = "speaking_level", nullable = false)
    private String speakingLevel;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "average_score")
    private Double averageScore;

    @Column(nullable = false)
    private boolean ended;

    @Column(nullable = false)
    private String payload;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Conversation() {
        // for JPA
    }

    public Conversation(String id, LanguagePair pair) {
        this.id = id;
        this.sourceLanguage = pair.source().value();
        this.targetLanguage = pair.target().value();
    }

    public void update(ConversationSummary summary, String payload, Instant now) {
        this.scene = summary.scene();
        this.answerMode = summary.answerMode();
        this.speakingLevel = summary.speakingLevel();
        this.startedAt = summary.startedAt();
        this.averageScore = summary.averageScore();
        this.ended = summary.ended();
        this.payload = payload;
        this.updatedAt = now;
    }

    public String getId() { return id; }
    public LanguagePair getPair() { return LanguagePair.of(sourceLanguage, targetLanguage); }
    public String getScene() { return scene; }
    public String getAnswerMode() { return answerMode; }
    public String getSpeakingLevel() { return speakingLevel; }
    public Instant getStartedAt() { return startedAt; }
    public Double getAverageScore() { return averageScore; }
    public boolean isEnded() { return ended; }
    public String getPayload() { return payload; }
    public Instant getUpdatedAt() { return updatedAt; }
}
