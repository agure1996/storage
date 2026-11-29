package dev.wordnomad.api.conversation.api;

import static dev.wordnomad.api.support.Fixtures.PAIR;
import static dev.wordnomad.api.support.Fixtures.PAIR_URL;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.wordnomad.api.conversation.ConversationService;
import dev.wordnomad.api.support.TestLanguages;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/** HTTP layer for conversations: the stored JSON goes out unchanged, and bad input is refused before the service. */
@WebMvcTest(ConversationController.class)
@Import({ConversationApiMapper.class, TestLanguages.class})
class ConversationControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    ConversationService conversationService;

    @Test
    void returnsTheStoredConversationAsJson() throws Exception {
        when(conversationService.payload(PAIR, "c1"))
                .thenReturn("{\"id\":\"c1\",\"turns\":[{\"role\":\"you\",\"text\":\"hoi\"}]}");

        mvc.perform(get(PAIR_URL + "/conversations/c1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.turns[0].text").value("hoi"));
    }

    @Test
    void refusesABodyWhoseIdDiffersFromTheUrl() throws Exception {
        mvc.perform(put(PAIR_URL + "/conversations/c1").contentType(MediaType.APPLICATION_JSON).content("{\"id\":\"c2\"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(conversationService);
    }

    @Test
    void refusesIdsTheContractDoesNotAllow() throws Exception {
        mvc.perform(get(PAIR_URL + "/conversations/not ok!")).andExpect(status().isBadRequest());
        verifyNoInteractions(conversationService);
    }
}
