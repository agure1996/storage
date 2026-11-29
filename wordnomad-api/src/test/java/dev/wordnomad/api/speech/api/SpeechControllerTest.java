package dev.wordnomad.api.speech.api;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.wordnomad.api.speech.SpeechClip;
import dev.wordnomad.api.speech.SpeechService;
import dev.wordnomad.api.speech.SpeechUnavailableException;
import dev.wordnomad.api.speech.SpeechVoice;
import dev.wordnomad.api.support.TestLanguages;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** HTTP layer for speech: the voice key maps to a voice, bad input never reaches the service, failures are 503. */
@WebMvcTest(SpeechController.class)
@Import(TestLanguages.class)
class SpeechControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    SpeechService speech;

    @Test
    void returnsWhereTheRecordingIs() throws Exception {
        when(speech.clipFor("شلونك؟", SpeechVoice.AR_G)).thenReturn(new SpeechClip("/audio/ar/63df012d89a9bb05.mp3", true));

        mvc.perform(post("/api/speech").contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"شلونك؟\",\"voice\":\"ar-g\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value("/audio/ar/63df012d89a9bb05.mp3"))
                .andExpect(jsonPath("$.made").value(true));
    }

    @Test
    void anUnknownVoiceOrEmptyTextIsABadRequest() throws Exception {
        mvc.perform(post("/api/speech").contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"hallo\",\"voice\":\"xx-q\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/speech").contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"\",\"voice\":\"nl-f\"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(speech);
    }

    @Test
    void whenTheVoiceServiceFailsItIs503SoTheBrowserUsesItsOwnVoice() throws Exception {
        when(speech.clipFor("hallo", SpeechVoice.NL_F)).thenThrow(new SpeechUnavailableException("refused"));

        mvc.perform(post("/api/speech").contentType(MediaType.APPLICATION_JSON).content("{\"text\":\"hallo\",\"voice\":\"nl-f\"}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.detail").value("refused"));
    }
}
