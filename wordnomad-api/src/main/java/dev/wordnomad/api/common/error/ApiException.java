package dev.wordnomad.api.common.error;

import org.springframework.http.HttpStatus;

import java.util.Map;

/**
 * Base class for every error we raise on purpose. Each subclass picks its HTTP status,
 * and {@link GlobalExceptionHandler} turns it into a JSON problem response.
 */
public abstract class ApiException extends RuntimeException {

    private final HttpStatus status;

    protected ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    /** Keep the original exception as the cause, so logs and test reports show what really went wrong. */
    protected ApiException(HttpStatus status, String message, Throwable cause) {
        super(message, cause);
        this.status = status;
    }

    public HttpStatus status() {
        return status;
    }

    /** Extra fields for the problem response (e.g. a {@code reason} code the web app reads). None by default. */
    public Map<String, Object> details() {
        return Map.of();
    }
}
