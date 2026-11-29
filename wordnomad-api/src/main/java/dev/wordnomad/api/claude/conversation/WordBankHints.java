package dev.wordnomad.api.claude.conversation;

import dev.wordnomad.api.content.Article;
import dev.wordnomad.api.content.WordBankEntry;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Free checks against the word bank, sent to Claude as hints so it misses less: a wrong de/het in front of a known
 * noun, and words one letter away from a word-bank word. At most six. (Ported from the web app unchanged.)
 */
public final class WordBankHints {

    static final int MAX = 6;
    private static final Pattern WORD = Pattern.compile("[a-zà-ÿ']+");

    private WordBankHints() {
    }

    public static List<String> of(String text, List<WordBankEntry> wordBank) {
        Map<String, WordBankEntry> bank = new LinkedHashMap<>();
        for (WordBankEntry e : wordBank) {
            bank.putIfAbsent(e.text().toLowerCase(Locale.ROOT), e);
        }
        List<String> keys = bank.keySet().stream().filter(k -> k.length() >= 4).toList();
        List<String> words = new ArrayList<>();
        Matcher m = WORD.matcher(text.toLowerCase(Locale.ROOT));
        while (m.find()) {
            words.add(m.group());
        }
        LinkedHashSet<String> hints = new LinkedHashSet<>();
        for (int i = 0; i < words.size(); i++) {
            String w = words.get(i);
            String nextWord = i + 1 < words.size() ? words.get(i + 1) : null;
            WordBankEntry next = nextWord == null ? null : bank.get(nextWord);
            String right = next == null ? null : articleOf(next.article());
            if ((w.equals("de") || w.equals("het")) && right != null && !right.equals(w)) {
                hints.add("\"" + w + " " + nextWord + "\" should be \"" + right + " " + nextWord + "\"");
            }
            if (w.length() >= 4 && !bank.containsKey(w)) {
                keys.stream().filter(k -> withinOneEdit(w, k)).findFirst().ifPresent(near ->
                        hints.add("\"" + w + "\" may be a misspelling of \"" + near + "\" (" + bank.get(near).translation() + ")"));
            }
        }
        return hints.stream().limit(MAX).toList();
    }

    private static String articleOf(Article article) {
        return switch (article) {
            case HET -> "het";
            case DE, PLURAL -> "de";
            case NONE -> null;
        };
    }

    /** True when two words differ by at most one letter added, removed, changed, or two neighbours swapped. */
    static boolean withinOneEdit(String a, String b) {
        if (Math.abs(a.length() - b.length()) > 1) {
            return false;
        }
        int i = 0;
        int j = 0;
        int edits = 0;
        while (i < a.length() && j < b.length()) {
            if (a.charAt(i) == b.charAt(j)) {
                i++;
                j++;
                continue;
            }
            if (++edits > 1) {
                return false;
            }
            if (a.length() > b.length()) {
                i++;
            } else if (b.length() > a.length()) {
                j++;
            } else if (j + 1 < b.length() && i + 1 < a.length() && a.charAt(i) == b.charAt(j + 1) && a.charAt(i + 1) == b.charAt(j)) {
                i += 2;
                j += 2;
            } else {
                i++;
                j++;
            }
        }
        return edits + (a.length() - i) + (b.length() - j) <= 1;
    }
}
