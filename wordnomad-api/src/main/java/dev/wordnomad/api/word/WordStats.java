package dev.wordnomad.api.word;

/** How many words sit in each memory band right now. */
public record WordStats(int strong, int ok, int fading, int lost, int known, int total) {
}
