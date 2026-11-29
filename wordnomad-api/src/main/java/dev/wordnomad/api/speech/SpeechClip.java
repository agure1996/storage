package dev.wordnomad.api.speech;

/**
 * Where a recording is, as the browser fetches it.
 *
 * @param url  e.g. "/audio/ar/3fa1c0ffee000000.mp3"
 * @param made true when it was made for this request, false when it already existed
 */
public record SpeechClip(String url, boolean made) {
}
