package dev.wordnomad.api.speech;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;
import java.time.Duration;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The edge-tts command line, and what happens when it can't run. Never calls Microsoft. */
class EdgeTtsSynthesizerTest {

    @TempDir
    Path dir;

    @Test
    void passesTheVoiceAndATextFileNeverTheTextItself() {
        EdgeTtsSynthesizer synthesizer = new EdgeTtsSynthesizer(new SpeechProperties(List.of("py", "-m", "edge_tts"), null, true));

        List<String> command = synthesizer.commandFor(dir.resolve("t.txt"), SpeechVoice.AR_G, dir.resolve("t.mp3"));

        assertThat(command).containsExactly("py", "-m", "edge_tts", "--voice=ar-AE-FatimaNeural",
                "--file=" + dir.resolve("t.txt").toAbsolutePath(), "--write-media=" + dir.resolve("t.mp3").toAbsolutePath());
    }

    @Test
    void aMissingCommandBecomesSpeechUnavailable() {
        EdgeTtsSynthesizer synthesizer = new EdgeTtsSynthesizer(
                new SpeechProperties(List.of("no-such-edge-tts-command-anywhere"), Duration.ofSeconds(5), true));

        assertThatThrownBy(() -> synthesizer.synthesize("hallo", SpeechVoice.NL_F, dir.resolve("t.mp3")))
                .isInstanceOf(SpeechUnavailableException.class)
                .hasMessageContaining("pip install edge-tts");
        assertThat(dir).isEmptyDirectory();
    }

    @Test
    void defaultsToPythonsLauncherAndTwentySeconds() {
        SpeechProperties defaults = new SpeechProperties(null, null, null);

        assertThat(defaults.command()).containsExactly("py", "-m", "edge_tts");
        assertThat(defaults.timeout()).isEqualTo(Duration.ofSeconds(20));
        assertThat(defaults.isEnabled()).isTrue();
    }
}
