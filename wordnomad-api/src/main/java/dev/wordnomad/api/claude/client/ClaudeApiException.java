package dev.wordnomad.api.claude.client;

import dev.wordnomad.api.common.error.ApiException;
import org.springframework.http.HttpStatus;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Claude could not be reached or refused the call. Becomes HTTP 502 (429 when rate limited), with a {@code reason}
 * the web app turns into a clear message, and Anthropic's own words in {@code upstreamMessage} when it sent any.
 */
public class ClaudeApiException extends ApiException {

    /** Why the call failed, as the web app sees it (the {@code reason} of the problem response). */
    public enum Reason {
        /** No answer at all: offline, DNS, timeout. */
        UNREACHABLE("unreachable"),
        /** 401/403: the API key is wrong or revoked. */
        KEY_REFUSED("keyRefused"),
        /** 400 saying the credit balance is too low. */
        NO_CREDIT("noCredit"),
        /** Any other 4xx: a request this model won't take (a setting, a model id ...). Needs a code or config fix. */
        REJECTED("rejected"),
        /** 429 from Anthropic. */
        RATE_LIMITED("rateLimited"),
        /** 5xx or 529: Anthropic is down or overloaded. Worth trying again later. */
        OVERLOADED("overloaded");

        private final String code;

        Reason(String code) {
            this.code = code;
        }

        public String code() {
            return code;
        }
    }

    private final int upstreamStatus;
    private final Reason reason;
    private final String upstreamMessage;

    /** A refusal with no readable body. */
    public ClaudeApiException(int upstreamStatus) {
        this(upstreamStatus, null);
    }

    /** @param upstreamMessage Anthropic's {@code error.message}, or null */
    public ClaudeApiException(int upstreamStatus, String upstreamMessage) {
        this(reasonFor(upstreamStatus, upstreamMessage), upstreamStatus, upstreamMessage, null);
    }

    /** Claude could not be reached at all (no HTTP status). {@code cause} says why: timeout, refused, DNS … */
    public static ClaudeApiException unreachable(Throwable cause) {
        return new ClaudeApiException(Reason.UNREACHABLE, 0, null, cause);
    }

    private ClaudeApiException(Reason reason, int upstreamStatus, String upstreamMessage, Throwable cause) {
        super(reason == Reason.RATE_LIMITED ? HttpStatus.TOO_MANY_REQUESTS : HttpStatus.BAD_GATEWAY,
                describe(reason, upstreamStatus), cause);
        this.reason = reason;
        this.upstreamStatus = upstreamStatus;
        this.upstreamMessage = upstreamMessage;
    }

    static Reason reasonFor(int status, String message) {
        if (status == 0) {
            return Reason.UNREACHABLE;
        }
        if (status == 401 || status == 403) {
            return Reason.KEY_REFUSED;
        }
        if (status == 429) {
            return Reason.RATE_LIMITED;
        }
        if (status == 400 && message != null && message.toLowerCase(Locale.ROOT).contains("credit balance")) {
            return Reason.NO_CREDIT;
        }
        return status >= 500 ? Reason.OVERLOADED : Reason.REJECTED;
    }

    public int upstreamStatus() {
        return upstreamStatus;
    }

    public Reason reason() {
        return reason;
    }

    public String upstreamMessage() {
        return upstreamMessage;
    }

    @Override
    public Map<String, Object> details() {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("reason", reason.code());
        if (upstreamMessage != null && !upstreamMessage.isBlank()) {
            details.put("upstreamMessage", upstreamMessage);
        }
        return details;
    }

    private static String describe(Reason reason, int status) {
        return switch (reason) {
            case UNREACHABLE -> "Could not reach the Claude API. Check the internet connection.";
            case KEY_REFUSED -> "The Claude API key was refused. Check ANTHROPIC_API_KEY.";
            case NO_CREDIT -> "The Claude account has no credit left. Top it up at console.anthropic.com.";
            case RATE_LIMITED -> "The Claude API is rate limiting. Wait a minute and try again.";
            case OVERLOADED -> "The Claude API is down or overloaded (" + status + "). Try again in a minute.";
            case REJECTED -> "The Claude API rejected the request (" + status + "). The server log says why.";
        };
    }
}
