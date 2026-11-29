package dev.wordnomad.api.conversation;

import com.fasterxml.jackson.databind.JsonNode;
import dev.wordnomad.api.common.error.ConflictException;
import dev.wordnomad.api.common.error.NotFoundException;
import dev.wordnomad.api.language.LanguagePair;
import java.time.Clock;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Saved conversation-practice sessions, kept per language pair. */
@Service
@Transactional(readOnly = true)
public class ConversationService {

    private final ConversationRepository repository;
    private final Clock clock;

    public ConversationService(ConversationRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    /** The 40 most recent conversations in {@code pair}, newest first. */
    public List<Conversation> recent(LanguagePair pair) {
        return repository.findRecent(pair);
    }

    /** The full conversation JSON, exactly as it was saved. Conversations of another pair count as not found. */
    public String payload(LanguagePair pair, String id) {
        return repository.findById(id)
                .filter(conversation -> conversation.getPair().equals(pair))
                .map(Conversation::getPayload)
                .orElseThrow(() -> new NotFoundException("Conversation", id));
    }

    /** Creates or replaces a conversation from the JSON the conversation page produces. */
    @Transactional
    public Conversation save(LanguagePair pair, JsonNode json) {
        ConversationSummary summary = ConversationSummary.fromJson(json);
        Conversation conversation = repository.findById(summary.id()).orElseGet(() -> new Conversation(summary.id(), pair));
        if (!conversation.getPair().equals(pair)) {
            throw new ConflictException("Conversation '" + summary.id() + "' belongs to " + conversation.getPair()
                    + ", not " + pair + ".");
        }
        conversation.update(summary, json.toString(), clock.instant());
        return repository.save(conversation);
    }
}
