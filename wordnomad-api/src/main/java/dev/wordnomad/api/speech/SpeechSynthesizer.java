package dev.wordnomad.api.speech;

import java.nio.file.Path;

/** Turns text into an mp3 with a neural voice. The real one runs edge-tts; tests use a fake. */
public interface SpeechSynthesizer {

    /**
     * Writes the recording to {@code target}.
     *
     * @throws SpeechUnavailableException when it can't (no internet, edge-tts missing, refused, too slow)
     */
    void synthesize(String text, SpeechVoice voice, Path target);
}
