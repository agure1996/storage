package dev.wordnomad.api.speech;

import dev.wordnomad.api.common.error.ApiException;
import org.springframework.http.HttpStatus;

/** A recording couldn't be made right now. Becomes HTTP 503; the browser then uses its own voice. */
public class SpeechUnavailableException extends ApiException {

    public SpeechUnavailableException(String message) {
        super(HttpStatus.SERVICE_UNAVAILABLE, message);
    }

    public SpeechUnavailableException(String message, Throwable cause) {
        super(HttpStatus.SERVICE_UNAVAILABLE, message, cause);
    }
}
