package dev.wordnomad.api.content.api;

import dev.wordnomad.api.content.ConjugationRow;
import dev.wordnomad.api.content.ConversationGuide;
import dev.wordnomad.api.content.ConversationScene;
import dev.wordnomad.api.content.Dialogue;
import dev.wordnomad.api.content.DialogueLine;
import dev.wordnomad.api.content.DialogueQuestion;
import dev.wordnomad.api.content.ExampleSentence;
import dev.wordnomad.api.content.ListeningDrills;
import dev.wordnomad.api.content.NumberWord;
import dev.wordnomad.api.content.PronunciationGuide;
import dev.wordnomad.api.content.SentencePart;
import dev.wordnomad.api.content.Speaker;
import dev.wordnomad.api.content.LocalPhrase;
import dev.wordnomad.api.content.SpeechProfile;
import dev.wordnomad.api.content.TalkStyle;
import dev.wordnomad.api.content.Verb;
import dev.wordnomad.api.content.VerbTense;
import dev.wordnomad.api.content.VowelGroup;
import dev.wordnomad.api.content.VowelPair;
import dev.wordnomad.api.content.VowelSound;
import dev.wordnomad.api.content.WordBankEntry;
import dev.wordnomad.api.content.WordOrderExample;
import dev.wordnomad.api.content.WordOrderGuide;
import dev.wordnomad.api.content.WordOrderRule;
import dev.wordnomad.api.content.WordOrderTask;
import dev.wordnomad.api.generated.model.ArticleDto;
import dev.wordnomad.api.generated.model.ConjugationRowDto;
import dev.wordnomad.api.generated.model.ConversationGuideDto;
import dev.wordnomad.api.generated.model.ConversationSceneDto;
import dev.wordnomad.api.generated.model.DialogueDto;
import dev.wordnomad.api.generated.model.DialogueLineDto;
import dev.wordnomad.api.generated.model.DialogueQuestionDto;
import dev.wordnomad.api.generated.model.DialoguesDto;
import dev.wordnomad.api.generated.model.ExampleSentenceDto;
import dev.wordnomad.api.generated.model.ExampleSentencesDto;
import dev.wordnomad.api.generated.model.ListeningDrillsDto;
import dev.wordnomad.api.generated.model.NumberWordDto;
import dev.wordnomad.api.generated.model.PronunciationGuideDto;
import dev.wordnomad.api.generated.model.SentencePartDto;
import dev.wordnomad.api.generated.model.SentenceRoleDto;
import dev.wordnomad.api.generated.model.SpeakerDto;
import dev.wordnomad.api.generated.model.LocalPhraseDto;
import dev.wordnomad.api.generated.model.ProfileSectionDto;
import dev.wordnomad.api.generated.model.SpeechProfileDto;
import dev.wordnomad.api.generated.model.TalkStyleDto;
import dev.wordnomad.api.generated.model.VerbDto;
import dev.wordnomad.api.generated.model.VerbTenseDto;
import dev.wordnomad.api.generated.model.VoiceDto;
import dev.wordnomad.api.generated.model.VowelGroupDto;
import dev.wordnomad.api.generated.model.VowelPairDto;
import dev.wordnomad.api.generated.model.VowelSoundDto;
import dev.wordnomad.api.generated.model.WordBankDto;
import dev.wordnomad.api.generated.model.WordBankEntryDto;
import dev.wordnomad.api.generated.model.WordOrderExampleDto;
import dev.wordnomad.api.generated.model.WordOrderGuideDto;
import dev.wordnomad.api.generated.model.WordOrderRuleDto;
import dev.wordnomad.api.generated.model.WordOrderTaskDto;
import java.util.List;

/** Converts course content to the contract models. Enums map by name, so the two must keep the same values. */
final class ContentApiMapper {

    private ContentApiMapper() {
    }

    static WordBankDto toWordBankDto(List<WordBankEntry> entries) {
        return new WordBankDto(entries.stream().map(ContentApiMapper::toDto).toList());
    }

    static ExampleSentencesDto toSentencesDto(List<ExampleSentence> sentences) {
        return new ExampleSentencesDto(sentences.stream()
                .map(s -> new ExampleSentenceDto(s.word(), s.text(), s.translation())
                        .transliteration(s.transliteration())
                        .dialect(s.dialect())
                        .dialectTransliteration(s.dialectTransliteration()))
                .toList());
    }

    static DialoguesDto toDialoguesDto(List<Dialogue> dialogues) {
        return new DialoguesDto(dialogues.stream().map(ContentApiMapper::toDto).toList());
    }

    static WordBankEntryDto toDto(WordBankEntry entry) {
        return new WordBankEntryDto(entry.rank(), entry.text(), entry.translation(), ArticleDto.valueOf(entry.article().name()))
                .transliteration(entry.transliteration())
                .dialect(entry.dialect())
                .dialectTransliteration(entry.dialectTransliteration());
    }

    static DialogueDto toDto(Dialogue dialogue) {
        return new DialogueDto(
                dialogue.id(),
                DialogueDto.LevelEnum.fromValue(dialogue.level().name()),
                dialogue.title(),
                dialogue.translation(),
                dialogue.speakers().stream().map(ContentApiMapper::toDto).toList(),
                dialogue.lines().stream().map(ContentApiMapper::toDto).toList(),
                dialogue.questions().stream().map(ContentApiMapper::toDto).toList());
    }

    private static SpeakerDto toDto(Speaker speaker) {
        return new SpeakerDto(speaker.name(), VoiceDto.valueOf(speaker.voice().name()));
    }

    private static DialogueLineDto toDto(DialogueLine line) {
        return new DialogueLineDto(line.speaker(), line.text(), line.translation())
                .transliteration(line.transliteration())
                .dialect(line.dialect())
                .dialectTransliteration(line.dialectTransliteration());
    }

    private static DialogueQuestionDto toDto(DialogueQuestion question) {
        return new DialogueQuestionDto(question.question(), question.options(), question.answer());
    }

    static PronunciationGuideDto toDto(PronunciationGuide guide) {
        return new PronunciationGuideDto(
                guide.phrases(),
                guide.verbs().stream().map(ContentApiMapper::toDto).toList(),
                guide.tenses().stream().map(ContentApiMapper::toDto).toList(),
                guide.vowelGroups().stream().map(ContentApiMapper::toDto).toList());
    }

    private static VerbDto toDto(Verb verb) {
        return new VerbDto(verb.infinitive(), verb.meaning(), verb.irregular());
    }

    private static VerbTenseDto toDto(VerbTense tense) {
        return new VerbTenseDto(
                VerbTenseDto.TenseEnum.fromValue(tense.tense().name()),
                tense.note(),
                tense.rows().stream().map(ContentApiMapper::toDto).toList());
    }

    private static ConjugationRowDto toDto(ConjugationRow row) {
        return new ConjugationRowDto(row.who(), row.spoken(), row.meaning(), row.forms());
    }

    private static VowelGroupDto toDto(VowelGroup group) {
        return new VowelGroupDto(group.title(), group.sounds().stream().map(ContentApiMapper::toDto).toList());
    }

    private static VowelSoundDto toDto(VowelSound sound) {
        return new VowelSoundDto(sound.spelling(), sound.soundsLike()).example(sound.example()).meaning(sound.meaning())
                .anchor(sound.anchor());
    }

    static ListeningDrillsDto toDto(ListeningDrills drills) {
        return new ListeningDrillsDto(
                drills.vowelPairs().stream().map(ContentApiMapper::toDto).toList(),
                drills.numbers().stream().map(ContentApiMapper::toDto).toList(),
                toDto(drills.wordOrder()));
    }

    private static VowelPairDto toDto(VowelPair pair) {
        return new VowelPairDto(pair.shortWord(), pair.longWord(), pair.meaning());
    }

    private static NumberWordDto toDto(NumberWord number) {
        return new NumberWordDto(number.value(), number.word(), number.commonSlip(), number.tip(), number.needsWork());
    }

    private static WordOrderGuideDto toDto(WordOrderGuide guide) {
        return new WordOrderGuideDto(
                guide.rules().stream().map(ContentApiMapper::toDto).toList(),
                guide.examples().stream().map(ContentApiMapper::toDto).toList(),
                guide.tasks().stream().map(ContentApiMapper::toDto).toList());
    }

    private static WordOrderRuleDto toDto(WordOrderRule rule) {
        return new WordOrderRuleDto(rule.rule(), rule.detail());
    }

    private static WordOrderExampleDto toDto(WordOrderExample example) {
        return new WordOrderExampleDto(example.title(), example.translation(),
                example.parts().stream().map(ContentApiMapper::toDto).toList());
    }

    private static SentencePartDto toDto(SentencePart part) {
        return new SentencePartDto(part.text(), SentenceRoleDto.valueOf(part.role().name()));
    }

    private static WordOrderTaskDto toDto(WordOrderTask task) {
        return new WordOrderTaskDto(task.translation(), task.words());
    }

    static ConversationGuideDto toDto(ConversationGuide guide) {
        return new ConversationGuideDto(
                guide.scenes().stream().map(ContentApiMapper::toDto).toList(),
                guide.styles().stream().map(ContentApiMapper::toDto).toList(),
                guide.learnerFocus(),
                guide.profiles().stream().map(ContentApiMapper::toDto).toList());
    }

    private static SpeechProfileDto toDto(SpeechProfile profile) {
        return new SpeechProfileDto(profile.dialect(), profile.summary(), profile.habits(),
                profile.sections().stream().map(s -> new ProfileSectionDto(s.id(), s.title(), s.phrases().stream().map(ContentApiMapper::toDto).toList())).toList());
    }

    private static LocalPhraseDto toDto(LocalPhrase phrase) {
        return new LocalPhraseDto(phrase.text(), phrase.transliteration(), phrase.meaning())
                .reply(phrase.reply())
                .replyTransliteration(phrase.replyTransliteration())
                .note(phrase.note());
    }

    private static ConversationSceneDto toDto(ConversationScene scene) {
        return new ConversationSceneDto(scene.id(), scene.label(), scene.partner(), VoiceDto.valueOf(scene.partnerVoice().name()),
                scene.place(), scene.goal(), scene.role(), scene.openingLine(), scene.openingTranslation())
                .dialect(scene.dialect());
    }

    private static TalkStyleDto toDto(TalkStyle style) {
        return new TalkStyleDto(style.id(), style.label(), style.note(), style.rule(), style.naturalVersion(), style.asksEveryTurn())
                .dialect(style.dialect());
    }
}
