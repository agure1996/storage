/**
 * Which languages and language pairs exist. {@link dev.wordnomad.api.language.LanguageCatalog} reads them from
 * {@code wordnomad.languages} in application.yml, checks them at start-up, and turns URL values into a
 * {@link dev.wordnomad.api.language.LanguagePair} (or a 404).
 */
package dev.wordnomad.api.language;
