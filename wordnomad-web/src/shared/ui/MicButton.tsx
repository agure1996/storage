import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { RecognitionState } from "@/shared/hooks/useRecognition";
import styles from "./MicButton.module.css";

interface Props {
  state: RecognitionState;
  onListen: () => void;
  /** Pressing it again while listening: stop now and use what was heard. Without it, a press while listening does nothing. */
  onStop?: () => void;
  size?: "md" | "lg";
  label?: string;
}

const BARS = 12;

/**
 * The voice pill: a round ink mic button that, while listening, grows into a pill with a moving level, the seconds
 * so far and a stop square; press it again to finish (it also finishes by itself after a pause). Underneath, what
 * is being heard, or in words why the microphone can't be used.
 */
export function MicButton({
  state,
  onListen,
  onStop,
  size = "lg",
  label,
}: Props) {
  const { t } = useTranslation();
  const listening = state.status === "listening";
  // Between the press and the recogniser hearing: a short "getting ready" (usually instant with a warm microphone).
  const starting = state.status === "starting";
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!listening) return;
    const started = Date.now();
    const timer = window.setInterval(
      () => setSeconds(Math.floor((Date.now() - started) / 1000)),
      250,
    );
    return () => {
      window.clearInterval(timer);
      setSeconds(0);
    };
  }, [listening]);

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={`${styles.mic} ${styles[size]} ${listening ? styles.live : ""} ${starting ? styles.starting : ""}`}
        aria-label={label ?? t("mic.start")}
        aria-pressed={listening || starting}
        onClick={() => (listening || starting ? onStop?.() : onListen())}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
          <path d="M12 17.5V21" />
        </svg>
        {listening && (
          <>
            <span className={styles.eq} aria-hidden="true">
              {Array.from({ length: BARS }, (_, i) => (
                <span
                  key={i}
                  style={{ animationDelay: `${(i * 137) % 900}ms` }}
                />
              ))}
            </span>
            <span className={styles.time} aria-hidden="true">
              0:{String(seconds).padStart(2, "0")}
            </span>
            <span className={styles.stop} aria-hidden="true" />
          </>
        )}
      </button>
      <span role="status" className={styles.note}>
        {starting
          ? t("mic.starting")
          : listening
            ? state.heard
              ? `${t("mic.heard")} ${state.heard}`
              : t("mic.listening")
            : state.status === "failed"
              ? t(`mic.problems.${state.problem}`)
              : ""}
      </span>
    </div>
  );
}
