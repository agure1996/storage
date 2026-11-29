package dev.wordnomad.api.conversation;

import static dev.wordnomad.api.support.Fixtures.PAIR;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.any;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.wordnomad.api.common.error.ConflictException;
import dev.wordnomad.api.common.error.NotFoundException;
import dev.wordnomad.api.language.LanguagePair;
import dev.wordnomad.api.support.Fixtures;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** A conversation belongs to exactly one language pair. */
@ExtendWith(MockitoExtension.class)
class ConversationServiceTest {

    private static final LanguagePair SPANISH = LanguagePair.of("en-GB", "es-ES");

    @Mock
    ConversationRepository repository;

    ConversationService service;

    @BeforeEach
    void setUp() {
        service = new ConversationService(repository, Fixtures.fixedClock());
    }

    @Test
    void savingAnIdThatBelongsToAnotherPairIsAConflict() throws Exception {
        when(repository.findById("c1")).thenReturn(Optional.of(new Conversation("c1", SPANISH)));

        assertThatThrownBy(() -> service.save(PAIR, new ObjectMapper().readTree("{\"id\":\"c1\"}")))
                .isInstanceOf(ConflictException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void conversationsOfAnotherPairAreNotVisible() {
        when(repository.findById("c1")).thenReturn(Optional.of(new Conversation("c1", SPANISH)));

        assertThatThrownBy(() -> service.payload(PAIR, "c1")).isInstanceOf(NotFoundException.class);
    }
}
