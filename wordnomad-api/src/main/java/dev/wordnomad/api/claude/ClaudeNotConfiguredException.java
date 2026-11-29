package dev.wordnomad.api.claude;

import dev.wordnomad.api.common.error.ApiException;
import org.springframework.http.HttpStatus;

/** No API key is set on the server. Becomes HTTP 503. */
public class ClaudeNotConfiguredException extends ApiException {

    public ClaudeNotConfiguredException() {
        super(HttpStatus.SERVICE_UNAVAILABLE,
                "No Claude API key is set on the server. Set the ANTHROPIC_API_KEY environment variable and restart.");
    }
}
