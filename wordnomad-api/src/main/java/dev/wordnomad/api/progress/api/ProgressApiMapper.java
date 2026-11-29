package dev.wordnomad.api.progress.api;

import dev.wordnomad.api.generated.model.ProgressDto;
import dev.wordnomad.api.generated.model.RequirementProgressDto;
import dev.wordnomad.api.progress.ProgressResult;
import dev.wordnomad.api.progress.RequirementResult;

/** Converts a {@link ProgressResult} to the contract model. Fractions (0–1) become whole percentages. */
final class ProgressApiMapper {

    private ProgressApiMapper() {
    }

    static ProgressDto toDto(ProgressResult result) {
        return new ProgressDto(
                result.current().tag(),
                result.current().name(),
                percent(result.progressToNext()),
                result.knownWords(),
                result.nextRequirements().stream().map(ProgressApiMapper::toDto).toList())
                .nextLevel(result.next() == null ? null : result.next().tag())
                .nextLevelName(result.next() == null ? null : result.next().name());
    }

    static RequirementProgressDto toDto(RequirementResult requirement) {
        return new RequirementProgressDto(requirement.label(), percent(requirement.progress()),
                requirement.met(), requirement.value());
    }

    private static int percent(double fraction) {
        return (int) Math.round(fraction * 100);
    }
}
