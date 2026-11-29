package dev.wordnomad.api.word;

/** How well a word is remembered right now, based on its current (decayed) score. */
public enum WordBand {
    STRONG(75),
    OK(50),
    FADING(25),
    LOST(0);

    private final double minimumScore;

    WordBand(double minimumScore) {
        this.minimumScore = minimumScore;
    }

    public static WordBand of(double score) {
        for (WordBand band : values()) {
            if (score >= band.minimumScore) {
                return band;
            }
        }
        return LOST;
    }
}
