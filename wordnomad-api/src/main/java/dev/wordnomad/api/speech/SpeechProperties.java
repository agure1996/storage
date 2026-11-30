package dev.wordnomad.api.speech;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;
import java.util.List;

/**
 * How recordings are made on request, bound from {@code wordnomad.speech.*}. Every setting is optional:
 * <ul>
 *   <li>{@code command}: how to start edge-tts. Default {@code py -m edge_tts}, the same Python that runs
 *       generate_audio.py on Windows. Elsewhere set e.g. {@code [python3, -m, edge_tts]}.</li>
 *   <li>{@code timeout}: how long one recording may take before giving up (default 20 s).</li>
 *   <li>{@code enabled}: false to never make recordings (the browser's voice is used instead).</li>
 * </ul>
 */
@ConfigurationProperties(prefix = "wordnomad.speech")
public record SpeechProperties(List<String> command, Duration timeout, Boolean enabled) {

    static final List<String> DEFAULT_COMMAND = List.of("py", "-m", "edge_tts");
    static final Duration DEFAULT_TIMEOUT = Duration.ofSeconds(20);

    public SpeechProperties {
        command = command == null || command.isEmpty() ? DEFAULT_COMMAND : List.copyOf(command);
        timeout = timeout == null ? DEFAULT_TIMEOUT : timeout;
        enabled = enabled == null || enabled;
    }

    public boolean isEnabled() {
        return enabled;
    }
}
