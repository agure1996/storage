package dev.wordnomad.api.common.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Where the recorded voices live on disk: the folder generate_audio.py writes ({@code index.js} plus one sub-folder
 * per language: {@code nl/}, {@code en/}, {@code ar/}). Bound from {@code wordnomad.audio.*} in application.yml.
 */
@Validated
@ConfigurationProperties(prefix = "wordnomad.audio")
public record AudioProperties(@NotBlank String dir) {
}
