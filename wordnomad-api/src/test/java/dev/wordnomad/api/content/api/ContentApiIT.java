package dev.wordnomad.api.content.api;

import static dev.wordnomad.api.support.Fixtures.PAIR_URL;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.wordnomad.api.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

/** The real content files, served end to end, including the 304 a browser gets on its second visit. */
@AutoConfigureMockMvc
@IntegrationTest
class ContentApiIT {

    @Autowired
    MockMvc mvc;

    @Test
    void wordBankIsServedThenNotModified() throws Exception {
        String etag = mvc.perform(get(PAIR_URL + "/content/word-bank"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entries[0].rank").value(1))
                .andExpect(jsonPath("$.entries.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1000)))
                .andReturn().getResponse().getHeader("ETag");

        mvc.perform(get(PAIR_URL + "/content/word-bank").header("If-None-Match", etag))
                .andExpect(status().isNotModified());
    }

    @Test
    void arabicComesWithKhaleejiOrEgyptian() throws Exception {
        String arabic = "/api/pairs/en-GB/ar-SA/content/";
        mvc.perform(get(arabic + "word-bank")).andExpect(status().isOk())
                .andExpect(jsonPath("$.entries[?(@.translation == 'what')].dialect").value("وِشْ"));
        mvc.perform(get(arabic + "word-bank?dialect=ar-EG")).andExpect(status().isOk())
                .andExpect(jsonPath("$.entries[?(@.translation == 'what')].dialect").value("إِيه"));
        mvc.perform(get(arabic + "sentences?dialect=ar-EG")).andExpect(status().isOk());
        mvc.perform(get(arabic + "dialogues?dialect=ar-EG")).andExpect(status().isOk());
    }

    @Test
    void sentencesAndDialoguesAreServed() throws Exception {
        mvc.perform(get(PAIR_URL + "/content/sentences")).andExpect(status().isOk()).andExpect(jsonPath("$.sentences[0].word").exists());
        mvc.perform(get(PAIR_URL + "/content/dialogues"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-cache"))
                .andExpect(jsonPath("$.dialogues[0].level").value("A0"));
    }
}
