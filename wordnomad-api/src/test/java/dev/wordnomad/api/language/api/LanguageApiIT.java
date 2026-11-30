package dev.wordnomad.api.language.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.wordnomad.api.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

/** The catalog as configured in application.yml, end to end. */
@AutoConfigureMockMvc
@IntegrationTest
class LanguageApiIT {

    @Autowired
    MockMvc mvc;

    @Test
    void listsTheConfiguredLanguagesAndPairs() throws Exception {
        mvc.perform(get("/api/languages"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.defaultPair.source").value("en-GB"))
                .andExpect(jsonPath("$.defaultPair.target").value("nl-NL"))
                .andExpect(jsonPath("$.languages[?(@.code == 'nl-NL')].ttsVoice").value("nl-NL-FennaNeural"))
                .andExpect(jsonPath("$.languages[?(@.code == 'nl-NL')].flagEmoji").value("\uD83C\uDDF3\uD83C\uDDF1"))
                .andExpect(jsonPath("$.languages[?(@.code == 'ar-SA')].dialects[0].name").value("Khaleeji"))
                .andExpect(jsonPath("$.languages[?(@.code == 'ar-SA')].dialects[1].locale").value("ar-EG"))
                .andExpect(jsonPath("$.languages[?(@.code == 'ar-SA')].dialects[1].flagEmoji").value("\uD83C\uDDEA\uD83C\uDDEC"));
    }

    @Test
    void progressIsKeptPerPair() throws Exception {
        mvc.perform(get("/api/pairs/en-GB/nl-NL/progress")).andExpect(status().isOk());
        mvc.perform(get("/api/pairs/en-GB/fr-FR/progress")).andExpect(status().isNotFound());
    }
}
