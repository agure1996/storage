/**
 * Course content: the material that is the same for every learner of a pair (the word bank, example sentences,
 * listening dialogues). Progress, which is per learner, lives in the {@code word} and {@code practice} packages.
 * <p>
 * Content is read from JSON files on the classpath, at {@code content/{target}/{source}/{file}.json}
 * (see {@link dev.wordnomad.api.content.ClasspathCourseContentSource}), and cached in memory after the first read.
 * Today the files are in {@code src/main/resources/content}; they can later move into their own jar per language
 * (a Maven dependency) without any code change, because only the classpath location matters.
 */
package dev.wordnomad.api.content;
