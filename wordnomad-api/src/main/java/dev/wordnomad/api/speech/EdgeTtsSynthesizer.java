package dev.wordnomad.api.speech;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Makes a recording by running edge-tts (the Python package generate_audio.py uses), which asks Microsoft's online
 * neural voices, the same ones Edge reads aloud with.
 * <p>
 * The text goes in through a UTF-8 file ({@code --file}), not the command line: no shell is involved, so nothing in
 * the text can run as a command, and quotes or Arabic in it can't be mangled by how Windows passes arguments.
 */
@Component
public class EdgeTtsSynthesizer implements SpeechSynthesizer {

    private static final Logger log = LoggerFactory.getLogger(EdgeTtsSynthesizer.class);

    private final SpeechProperties properties;

    public EdgeTtsSynthesizer(SpeechProperties properties) {
        this.properties = properties;
    }

    @Override
    public void synthesize(String text, SpeechVoice voice, Path target) {
        Path textFile = target.resolveSibling(target.getFileName() + ".txt");
        // edge-tts's messages go to a file, not a pipe: a full pipe nobody reads would stall the process.
        Path outputFile = target.resolveSibling(target.getFileName() + ".log");
        try {
            Files.writeString(textFile, text, StandardCharsets.UTF_8);
            run(commandFor(textFile, voice, target), voice, target, outputFile);
        } catch (IOException e) {
            throw new SpeechUnavailableException("Couldn't prepare the text for edge-tts.", e);
        } finally {
            deleteQuietly(textFile);
            deleteQuietly(outputFile);
        }
    }

    private void run(List<String> command, SpeechVoice voice, Path target, Path outputFile) {
        Process process;
        try {
            process = new ProcessBuilder(command).redirectErrorStream(true).redirectOutput(outputFile.toFile()).start();
        } catch (IOException e) {
            throw new SpeechUnavailableException(
                    "Couldn't start edge-tts (" + String.join(" ", properties.command())
                            + "). Install it with: pip install edge-tts", e);
        }
        try {
            boolean done = process.waitFor(properties.timeout().toMillis(), TimeUnit.MILLISECONDS);
            if (!done) {
                process.destroyForcibly();
                throw new SpeechUnavailableException("edge-tts took longer than " + properties.timeout().toSeconds() + " s.");
            }
            String output = Files.exists(outputFile) ? Files.readString(outputFile, StandardCharsets.UTF_8).strip() : "";
            if (process.exitValue() != 0 || !Files.isRegularFile(target) || Files.size(target) == 0) {
                log.warn("edge-tts failed for voice {} (exit {}): {}", voice.key(), process.exitValue(), output);
                throw new SpeechUnavailableException(
                        "The voice service couldn't make this recording (no internet, or Microsoft refused).");
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            process.destroyForcibly();
            throw new SpeechUnavailableException("Stopped while making the recording.", e);
        } catch (IOException e) {
            throw new SpeechUnavailableException("Couldn't read edge-tts's result.", e);
        }
    }

    /** The command line: the configured edge-tts command, then voice, the text file and where to write the mp3. */
    List<String> commandFor(Path textFile, SpeechVoice voice, Path target) {
        List<String> command = new ArrayList<>(properties.command());
        command.add("--voice=" + voice.neuralVoice());
        command.add("--file=" + textFile.toAbsolutePath());
        command.add("--write-media=" + target.toAbsolutePath());
        return command;
    }

    private static void deleteQuietly(Path file) {
        try {
            Files.deleteIfExists(file);
        } catch (IOException ignored) {
            // a stray helper file next to the recordings is harmless
        }
    }
}
