package dev.wordnomad.api.speech;

import dev.wordnomad.api.common.config.AudioProperties;
import dev.wordnomad.api.common.error.BadRequestException;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.concurrent.ConcurrentHashMap;

/**
 * A recording for any short text: the existing file when there is one, otherwise made now and kept.
 * <p>
 * Files are named exactly like generate_audio.py names them ({@code <language>/<first 16 hex of
 * sha1("voice|text")>.mp3}), so a text recorded ahead of time is found here too and nothing is fetched twice.
 * A new recording is written to a temporary file first and then moved into place, so a half-written file is never
 * served; two requests for the same text at once make it only once.
 */
@Service
public class SpeechService {

    private final Path audioDir;
    private final SpeechSynthesizer synthesizer;
    private final SpeechProperties properties;
    private final ConcurrentHashMap<String, Object> locks = new ConcurrentHashMap<>();

    public SpeechService(AudioProperties audio, SpeechSynthesizer synthesizer, SpeechProperties properties) {
        this.audioDir = Path.of(audio.dir()).toAbsolutePath().normalize();
        this.synthesizer = synthesizer;
        this.properties = properties;
    }

    public SpeechClip clipFor(String rawText, SpeechVoice voice) {
        String text = rawText.strip().replaceAll("\\s+", " ");
        if (text.isEmpty()) {
            throw new BadRequestException("text: must not be blank");
        }
        String name = fileName(voice, text);
        Path file = audioDir.resolve(name);
        if (exists(file)) {
            return new SpeechClip(url(name), false);
        }
        if (!properties.isEnabled()) {
            throw new SpeechUnavailableException("Making recordings on request is switched off (wordnomad.speech.enabled).");
        }
        synchronized (locks.computeIfAbsent(name, k -> new Object())) {
            try {
                if (exists(file)) {
                    return new SpeechClip(url(name), false);
                }
                make(text, voice, file);
                return new SpeechClip(url(name), true);
            } finally {
                locks.remove(name);
            }
        }
    }

    private void make(String text, SpeechVoice voice, Path file) {
        Path temp = null;
        try {
            Files.createDirectories(file.getParent());
            temp = Files.createTempFile(file.getParent(), "making-", ".mp3");
            Files.delete(temp); // edge-tts writes the file itself
            synthesizer.synthesize(text, voice, temp);
            try {
                Files.move(temp, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } catch (AtomicMoveNotSupportedException e) {
                Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            throw new SpeechUnavailableException("Couldn't save the recording in " + audioDir + ".", e);
        } finally {
            deleteQuietly(temp);
        }
    }

    /** "ar/3fa1c0ffee000000.mp3": the same name generate_audio.py gives this voice and text. */
    static String fileName(SpeechVoice voice, String text) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-1").digest((voice.key() + "|" + text).getBytes(StandardCharsets.UTF_8));
            return voice.folder() + "/" + HexFormat.of().formatHex(hash).substring(0, 16) + ".mp3";
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-1 is always available in the JDK", e);
        }
    }

    private static String url(String name) {
        return "/audio/" + name;
    }

    private static boolean exists(Path file) {
        try {
            return Files.isRegularFile(file) && Files.size(file) > 0;
        } catch (IOException e) {
            return false;
        }
    }

    private static void deleteQuietly(Path temp) {
        if (temp == null) {
            return;
        }
        try {
            Files.deleteIfExists(temp);
        } catch (IOException ignored) {
            // a stray temp file is harmless; it is never served under a real name
        }
    }
}
