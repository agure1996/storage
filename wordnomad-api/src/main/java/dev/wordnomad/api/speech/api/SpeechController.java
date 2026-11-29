package dev.wordnomad.api.speech.api;

import dev.wordnomad.api.generated.api.SpeechApi;
import dev.wordnomad.api.generated.model.SpeechClipDto;
import dev.wordnomad.api.generated.model.SpeechRequestDto;
import dev.wordnomad.api.speech.SpeechClip;
import dev.wordnomad.api.speech.SpeechService;
import dev.wordnomad.api.speech.SpeechVoice;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/** Implements the "Speech" part of the contract. */
@RestController
public class SpeechController implements SpeechApi {

    private final SpeechService speech;

    public SpeechController(SpeechService speech) {
        this.speech = speech;
    }

    @Override
    public ResponseEntity<SpeechClipDto> createSpeech(SpeechRequestDto request) {
        SpeechClip clip = speech.clipFor(request.getText(), SpeechVoice.fromKey(request.getVoice().getValue()));
        return ResponseEntity.ok(new SpeechClipDto(clip.url(), clip.made()));
    }
}
