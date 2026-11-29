package dev.wordnomad.api.speech;

import java.util.Arrays;

/**
 * The recorded voices, keyed as in audio/index.js and generate_audio.py ({@code nl-f}, {@code ar-g} …), each with
 * the Microsoft neural voice that speaks it. Keep this list in step with VOICES in generate_audio.py, so a text
 * recorded ahead of time and one made on request land in the same file.
 */
public enum SpeechVoice {
    NL_F("nl-f", "nl-NL-FennaNeural"),
    NL_C("nl-c", "nl-NL-ColetteNeural"),
    NL_M("nl-m", "nl-NL-MaartenNeural"),
    EN("en", "en-GB-SoniaNeural"),
    AR_F("ar-f", "ar-SA-ZariyahNeural"),
    AR_M("ar-m", "ar-SA-HamedNeural"),
    AR_G("ar-g", "ar-AE-FatimaNeural"),
    AR_K("ar-k", "ar-AE-HamdanNeural"),
    AR_E("ar-e", "ar-EG-SalmaNeural"),
    AR_S("ar-s", "ar-EG-ShakirNeural");

    private final String key;
    private final String neuralVoice;

    SpeechVoice(String key, String neuralVoice) {
        this.key = key;
        this.neuralVoice = neuralVoice;
    }

    /** As in audio/index.js: "nl-f", "ar-g", "en". */
    public String key() {
        return key;
    }

    /** The edge-tts voice name, e.g. "ar-AE-FatimaNeural". */
    public String neuralVoice() {
        return neuralVoice;
    }

    /** The sub-folder of the audio folder its recordings go in: the language part of the key ("ar"). */
    public String folder() {
        int dash = key.indexOf('-');
        return dash < 0 ? key : key.substring(0, dash);
    }

    public static SpeechVoice fromKey(String key) {
        return Arrays.stream(values())
                .filter(v -> v.key.equals(key))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unknown voice '" + key + "'"));
    }
}
