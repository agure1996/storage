package dev.wordnomad.api.progress;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import static dev.wordnomad.api.support.Fixtures.PAIR_URL;

import dev.wordnomad.api.support.Fixtures;
import dev.wordnomad.api.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@AutoConfigureMockMvc
@IntegrationTest
@Transactional
class ProgressApiIT {

    @Autowired
    MockMvc mvc;

    @Autowired
    LevelFloorRepository floors;

    @Test
    void freshDatabaseIsA0() throws Exception {
        mvc.perform(get(PAIR_URL + "/progress"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.level").value("A0"))
                .andExpect(jsonPath("$.nextLevel").value("A1.1"));
    }

    @Test
    void recordedAttemptsAreReturned() throws Exception {
        mvc.perform(post(PAIR_URL + "/attempts").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mode\":\"DICTATION\",\"level\":\"WORDS\",\"correct\":true}"))
                .andExpect(status().isCreated());

        mvc.perform(get(PAIR_URL + "/attempts?days=1"))
                .andExpect(jsonPath("$[0].mode").value("DICTATION"));
    }

    @Test
    void aTierReachedBeforeHoldsEvenWhenEverythingHasFaded() throws Exception {
        floors.save(new LevelFloor(LevelFloorRepository.keyOf(Fixtures.PAIR), "A1", Fixtures.NOW));

        mvc.perform(get(PAIR_URL + "/progress"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.level").value("A1"))
                .andExpect(jsonPath("$.nextLevel").value("A2.1"));
        assertThat(floors.findIn(Fixtures.PAIR)).get().extracting(LevelFloor::getTier).isEqualTo("A1");
    }
}
