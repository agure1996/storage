package dev.wordnomad.api.progress;

import dev.wordnomad.api.practice.ContentLevel;
import dev.wordnomad.api.practice.PracticeMode;

import java.time.Instant;

/** The facts about one answer that progress needs, without any database types. */
public record AttemptSnapshot(PracticeMode mode, ContentLevel level, boolean correct, Instant at) {
}
