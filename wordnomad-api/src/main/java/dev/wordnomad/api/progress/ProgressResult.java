package dev.wordnomad.api.progress;

import java.util.List;

/**
 * Where you stand. {@code next} is null when every measurable milestone is reached.
 */
public record ProgressResult(
        Milestone current,
        Milestone next,
        double progressToNext,
        List<RequirementResult> nextRequirements,
        int knownWords) {
}
