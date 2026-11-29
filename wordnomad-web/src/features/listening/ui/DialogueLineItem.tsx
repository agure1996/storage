import { useTranslation } from "react-i18next";
import {
  TargetText,
  useLanguage,
  useMainForm,
  useTarget,
} from "@/features/language";
import type { Schemas } from "@/shared/api/client";
import { useRecognition } from "@/shared/hooks/useRecognition";
import { scoreSpeech } from "@/shared/lib/textMatch";
import { SpeechResult } from "@/shared/ui";
import { markNewWords } from "@/features/words";
import styles from "./DialogueLineItem.module.css";

interface Props {
  index: number;
  line: Schemas["DialogueLine"];
  speaker: string;
  /** The speaker is a man: his dialect line is played with a male voice. */
  male?: boolean;
  /** Listen-first mode: the text is blurred until every question is answered. */
  veiled: boolean;
  showEnglish: boolean;
  playing: boolean;
  glossary: Map<string, string>;
  onPlay: () => void;
  onStopAudio: () => void;
}

/** One line of the dialogue: play it, read it (new words underlined, meaning on hover), and say it back. */
export function DialogueLineItem({
  index,
  line,
  speaker,
  male = false,
  veiled,
  showEnglish,
  playing,
  glossary,
  onPlay,
  onStopAudio,
}: Props) {
  const { t } = useTranslation("listening");
  const { t: tc } = useTranslation();
  const { target } = useLanguage();
  const dialect = useTarget().dialect;
  // Saying it back is marked against the main form (Khaleeji or MSA), heard in its own locale.
  const said = useMainForm().pick(line);
  const recognition = useRecognition(
    said.isDialect
      ? (dialect?.locale ?? target.speechLocale)
      : target.speechLocale,
  );
  const heard =
    recognition.state.status === "heard"
      ? scoreSpeech(said.text, recognition.state.guesses)
      : null;

  return (
    <li className={`${styles.line} ${playing ? styles.playing : ""}`}>
      <button
        type="button"
        className={styles.play}
        aria-label={t("dialogue.playLine", { n: index + 1 })}
        onClick={onPlay}
      >
        <svg viewBox="0 0 10 10" aria-hidden="true">
          <path d="M2 1l7 4-7 4z" />
        </svg>
      </button>
      <div className={styles.body}>
        <span className={styles.who}>{speaker}</span>
        {veiled ? (
          <>
            <p
              className={`${styles.text} ${styles.veil}`}
              aria-hidden="true"
              lang={target.code}
            >
              {line.text}
            </p>
            <span className="visually-hidden">{t("dialogue.hidden")}</span>
          </>
        ) : (
          <>
            {line.transliteration || line.dialect ? (
              // A line with script help (Arabic): vowel marks, transliteration and the dialect line, as the learner chose.
              <p className={styles.text}>
                <TargetText
                  text={line.text}
                  transliteration={line.transliteration}
                  dialect={line.dialect}
                  dialectTransliteration={line.dialectTransliteration}
                  male={male}
                />
              </p>
            ) : (
              <p className={styles.text} lang={target.code}>
                {markNewWords(line.text, glossary).map((part, i) =>
                  part.meaning ? (
                    <span
                      key={i}
                      className={styles.newWord}
                      title={part.meaning}
                      aria-label={t("dialogue.newWord", {
                        word: part.text,
                        meaning: part.meaning,
                      })}
                    >
                      {part.text}
                    </span>
                  ) : (
                    <span key={i}>{part.text}</span>
                  ),
                )}
              </p>
            )}
            {showEnglish && (
              <p className={styles.english}>{line.translation}</p>
            )}
            {recognition.supported && (
              <div className={styles.say}>
                {/* A quiet mic per line: seven amber mics would shout louder than the quiz. */}
                <button
                  type="button"
                  className={`${styles.mic} ${recognition.state.status === "listening" || recognition.state.status === "starting" ? styles.live : ""}`}
                  aria-label={t("dialogue.sayBack", { n: index + 1 })}
                  aria-pressed={
                    recognition.state.status === "listening" ||
                    recognition.state.status === "starting"
                  }
                  onClick={() => {
                    if (
                      recognition.state.status === "listening" ||
                      recognition.state.status === "starting"
                    )
                      return recognition.stop();
                    onStopAudio();
                    void recognition.listen();
                  }}
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    <rect x="9" y="3" width="6" height="11" rx="3" />
                    <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
                    <path d="M12 17.5V21" />
                  </svg>
                  {t("dialogue.sayBackNote")}
                </button>
                <span role="status" className={styles.sayNote}>
                  {recognition.state.status === "starting"
                    ? tc("mic.starting")
                    : recognition.state.status === "listening"
                      ? recognition.state.heard
                        ? `${tc("mic.heard")} ${recognition.state.heard}`
                        : tc("mic.listening")
                      : recognition.state.status === "failed"
                        ? tc(`mic.problems.${recognition.state.problem}`)
                        : ""}
                </span>
              </div>
            )}
            {heard && <SpeechResult score={heard} lang={target.code} />}
          </>
        )}
      </div>
    </li>
  );
}
