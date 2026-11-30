package dev.wordnomad.api.speech;

import dev.wordnomad.api.common.config.AudioProperties;
import dev.wordnomad.api.common.error.BadRequestException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Pure unit test: a fake synthesizer instead of edge-tts, and a temporary audio folder. */
class SpeechServiceTest {

    @TempDir
    Path audioDir;

    /** Records what it was asked to say, and writes a small fake mp3 (or fails, when told to). */
    static class FakeSynthesizer implements SpeechSynthesizer {
        final List<String> said = new ArrayList<>();
        boolean fail;

        @Override
        public void synthesize(String text, SpeechVoice voice, Path target) {
            said.add(voice.key() + "|" + text);
            if (fail) {
                throw new SpeechUnavailableException("refused");
            }
            try {
                Files.write(target, new byte[] {1, 2, 3});
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }
    }

    private final FakeSynthesizer synthesizer = new FakeSynthesizer();

    private SpeechService service(boolean enabled) {
        return new SpeechService(new AudioProperties(audioDir.toString()), synthesizer, new SpeechProperties(null, null, enabled));
    }

    @Test
    void namesFilesExactlyLikeGenerateAudioPy() {
        // Values from generate_audio.py's name_for(): language folder + first 16 hex of sha1("voice|text").
        assertThat(SpeechService.fileName(SpeechVoice.NL_F, "de fiets")).isEqualTo("nl/70a84384b89f1493.mp3");
        assertThat(SpeechService.fileName(SpeechVoice.AR_G, "شلونك؟")).isEqualTo("ar/63df012d89a9bb05.mp3");
    }

    @Test
    void makesARecordingOnceAndThenReusesIt() {
        SpeechService service = service(true);

        SpeechClip first = service.clipFor("  شلونك؟ ", SpeechVoice.AR_G);
        SpeechClip again = service.clipFor("شلونك؟", SpeechVoice.AR_G);

        assertThat(first).isEqualTo(new SpeechClip("/audio/ar/63df012d89a9bb05.mp3", true));
        assertThat(again).isEqualTo(new SpeechClip("/audio/ar/63df012d89a9bb05.mp3", false));
        assertThat(synthesizer.said).containsExactly("ar-g|شلونك؟");
        assertThat(audioDir.resolve("ar/63df012d89a9bb05.mp3")).hasBinaryContent(new byte[] {1, 2, 3});
    }

    @Test
    void aRecordingMadeAheadOfTimeIsServedWithoutAskingTheVoiceService() throws IOException {
        Files.createDirectories(audioDir.resolve("nl"));
        Files.write(audioDir.resolve("nl/70a84384b89f1493.mp3"), new byte[] {9});

        assertThat(service(false).clipFor("de fiets", SpeechVoice.NL_F)).isEqualTo(new SpeechClip("/audio/nl/70a84384b89f1493.mp3", false));
        assertThat(synthesizer.said).isEmpty();
    }

    @Test
    void aFailureLeavesNoFileBehindSoTheNextRequestTriesAgain() throws IOException {
        SpeechService service = service(true);
        synthesizer.fail = true;

        assertThatThrownBy(() -> service.clipFor("hallo", SpeechVoice.NL_F)).isInstanceOf(SpeechUnavailableException.class);
        try (var files = Files.walk(audioDir)) {
            assertThat(files.filter(Files::isRegularFile)).isEmpty();
        }

        synthesizer.fail = false;
        assertThat(service.clipFor("hallo", SpeechVoice.NL_F).made()).isTrue();
    }

    @Test
    void switchedOffOrBlankIsRefused() {
        assertThatThrownBy(() -> service(false).clipFor("hallo", SpeechVoice.NL_F)).isInstanceOf(SpeechUnavailableException.class);
        assertThatThrownBy(() -> service(true).clipFor("   ", SpeechVoice.NL_F)).isInstanceOf(BadRequestException.class);
        assertThat(synthesizer.said).isEmpty();
    }
}
