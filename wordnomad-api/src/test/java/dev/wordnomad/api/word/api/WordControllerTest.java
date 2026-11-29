package dev.wordnomad.api.word.api;

import static dev.wordnomad.api.support.Fixtures.NOW;
import static dev.wordnomad.api.support.Fixtures.PAIR;
import static dev.wordnomad.api.support.Fixtures.PAIR_URL;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.wordnomad.api.common.error.NotFoundException;
import dev.wordnomad.api.support.TestLanguages;
import dev.wordnomad.api.word.WordBand;
import dev.wordnomad.api.word.WordService;
import dev.wordnomad.api.word.WordView;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Tests only the HTTP layer: that the controller honours the contract (paths, status codes, JSON shape,
 * validation, language pair handling). The service is mocked; the language catalog is real.
 */
@WebMvcTest(WordController.class)
@Import(TestLanguages.class)
class WordControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    WordService wordService;

    @Test
    void returnsAWord() throws Exception {
        when(wordService.get(PAIR, "de-fiets"))
                .thenReturn(new WordView("de-fiets", "de fiets", "bike", 80, WordBand.STRONG, NOW, 3, 0, "fiets, not fits"));

        mvc.perform(get(PAIR_URL + "/words/de-fiets"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.text").value("de fiets"))
                .andExpect(jsonPath("$.translation").value("bike"))
                .andExpect(jsonPath("$.band").value("STRONG"))
                .andExpect(jsonPath("$.lastUsedAt").value("2026-10-16T12:00:00Z"))
                .andExpect(jsonPath("$.note").value("fiets, not fits"));
    }

    @Test
    void unknownWordGivesProblemJson404() throws Exception {
        when(wordService.get(PAIR, "nergens")).thenThrow(new NotFoundException("Word", "nergens"));

        mvc.perform(get(PAIR_URL + "/words/nergens"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Word 'nergens' was not found."));
    }

    @Test
    void answerWithoutCorrectFieldIsRejected() throws Exception {
        mvc.perform(post(PAIR_URL + "/words/de-fiets/answers").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(wordService);
    }

    @Test
    void recordsAnAnswer() throws Exception {
        when(wordService.recordAnswer(eq(PAIR), eq("de-fiets"), eq(true), eq("de fiets"), isNull()))
                .thenReturn(new WordView("de-fiets", "de fiets", "bike", 70, WordBand.OK, NOW, 1, 0, null));

        mvc.perform(post(PAIR_URL + "/words/de-fiets/answers").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"correct\":true,\"text\":\"de fiets\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentScore").value(70.0));
    }

    @Test
    void addsAWord() throws Exception {
        when(wordService.addWord(PAIR, "de-fiets", "de fiets", "bike"))
                .thenReturn(new WordView("de-fiets", "de fiets", "bike", 30, WordBand.FADING, NOW, 0, 0, null));

        mvc.perform(put(PAIR_URL + "/words/de-fiets").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"de fiets\",\"translation\":\"bike\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.band").value("FADING"));
    }

    @Test
    void addingAWordNeedsItsText() throws Exception {
        mvc.perform(put(PAIR_URL + "/words/de-fiets").contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"\"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(wordService);
    }

    @Test
    void rejectsIdsThatAreNotSlugs() throws Exception {
        mvc.perform(get(PAIR_URL + "/words/NOT A SLUG")).andExpect(status().isBadRequest());
        verifyNoInteractions(wordService);
    }

    @Test
    void unsupportedLanguagePairIs404() throws Exception {
        mvc.perform(get("/api/pairs/en-GB/es-ES/words"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("GET /api/languages")));
        verifyNoInteractions(wordService);
    }

    @Test
    void badlyFormedLanguageCodeIs400() throws Exception {
        mvc.perform(get("/api/pairs/english/dutch/words")).andExpect(status().isBadRequest());
        verifyNoInteractions(wordService);
    }
}
