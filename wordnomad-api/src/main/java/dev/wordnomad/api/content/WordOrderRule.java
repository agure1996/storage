package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * One word-order rule.
 *
 * @param rule   the rule in one line, shown in bold
 * @param detail what it means in practice
 */
public record WordOrderRule(String rule, String detail) {

    public WordOrderRule {
        notBlank(rule, "rule");
        notBlank(detail, "detail");
    }
}
