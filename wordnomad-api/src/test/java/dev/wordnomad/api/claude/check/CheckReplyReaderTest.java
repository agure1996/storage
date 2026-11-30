package dev.wordnomad.api.claude.check;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CheckReplyReaderTest {

    @Test
    void readsTheFourFields() {
        SentenceCheck.Answer answer = CheckReplyReader.read("""
                {"corrected":"Ik ben toe aan koffie.","reason":"Capital and full stop.",
                 "translation":"I'm ready for a coffee.","words":[{"word":"toe aan","meaning":"ready for"}]}""",
                "end_turn", "ik ben toe aan koffie");

        assertThat(answer.corrected()).isEqualTo("Ik ben toe aan koffie.");
        assertThat(answer.reason()).isEqualTo("Capital and full stop.");
        assertThat(answer.translation()).isEqualTo("I'm ready for a coffee.");
        assertThat(answer.words()).containsExactly(new SentenceCheck.CheckedWord("toe aan", "ready for"));
    }

    @Test
    void findsTheJsonEvenWithWordsAroundIt() {
        SentenceCheck.Answer answer = CheckReplyReader.read("Sure! {\"corrected\":\"Hallo.\",\"reason\":\"\",\"translation\":\"Hello.\"} Done.",
                "end_turn", "hallo");

        assertThat(answer.translation()).isEqualTo("Hello.");
        assertThat(answer.words()).isEmpty();
    }

    @Test
    void keepsOnlyWhatWasAskedFor() {
        String many = "{\"word\":\"w\",\"meaning\":\"m\"},".repeat(10);
        SentenceCheck.Answer answer = CheckReplyReader.read("""
                {"corrected":"Hallo.","reason":"x","translation":"Hello.","html":"<script>alert(1)</script>",
                 "words":[%s {"word":"","meaning":"empty"}, {"word":42,"meaning":"not text"}]}""".formatted(many),
                "end_turn", "hallo");

        assertThat(answer.words()).hasSize(CheckPrompt.MAX_WORDS);
        assertThat(answer.words()).allSatisfy(w -> assertThat(w.word()).isEqualTo("w"));
    }

    @Test
    void usesTheOriginalWhenThereIsNoCorrection() {
        SentenceCheck.Answer answer = CheckReplyReader.read("{\"translation\":\"Hello.\"}", "end_turn", "hallo");

        assertThat(answer.corrected()).isEqualTo("hallo");
        assertThat(answer.reason()).isEmpty();
    }

    @Test
    void capsLongFields() {
        String reply = "{\"corrected\":\"x\",\"reason\":\"%s\",\"translation\":\"t\"}".formatted("a".repeat(1000));

        assertThat(CheckReplyReader.read(reply, "end_turn", "x").reason()).hasSize(CheckReplyReader.MAX_REASON + 1);
    }

    @Test
    void anUnreadableAnswerIsGarbledOrCutOff() {
        assertThatThrownBy(() -> CheckReplyReader.read("I can't help with that.", "end_turn", "x"))
                .isInstanceOfSatisfying(UnreadableCheckException.class, e -> {
                    assertThat(e.cutOff()).isFalse();
                    assertThat(e.details()).containsEntry("reason", "garbled");
                });
        assertThatThrownBy(() -> CheckReplyReader.read("{\"corrected\":\"Ik ben", "max_tokens", "x"))
                .isInstanceOfSatisfying(UnreadableCheckException.class, e -> assertThat(e.details()).containsEntry("reason", "cutOff"));
        assertThatThrownBy(() -> CheckReplyReader.read("{\"corrected\":\"x\"}", "end_turn", "x"))
                .isInstanceOf(UnreadableCheckException.class);   // no translation: not the shape asked for
    }
}
