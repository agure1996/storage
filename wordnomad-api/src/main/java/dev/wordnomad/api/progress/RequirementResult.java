package dev.wordnomad.api.progress;

/** How far you are on one requirement. {@code progress} runs from 0 to 1. */
public record RequirementResult(Requirement requirement, String label, double progress, boolean met, String value) {
}
