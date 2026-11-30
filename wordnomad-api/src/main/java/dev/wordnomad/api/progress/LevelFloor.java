package dev.wordnomad.api.progress;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

/** The highest full tier (A1, A2 …) reached in one language pair: the level never drops below it. */
@Entity
@Table(name = "level_floor")
public class LevelFloor {

    /** "en-GB>nl-NL". */
    @Id
    private String pair;

    @Column(nullable = false)
    private String tier;

    @Column(name = "reached_at", nullable = false)
    private Instant reachedAt;

    protected LevelFloor() {
        // for JPA
    }

    public LevelFloor(String pair, String tier, Instant reachedAt) {
        this.pair = pair;
        this.tier = tier;
        this.reachedAt = reachedAt;
    }

    /** Moves the floor up to a higher tier. */
    public void raiseTo(String newTier, Instant at) {
        this.tier = newTier;
        this.reachedAt = at;
    }

    public String getPair() { return pair; }
    public String getTier() { return tier; }
    public Instant getReachedAt() { return reachedAt; }
}
