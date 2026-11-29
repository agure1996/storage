import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import { Button, Card, Segmented } from '@/shared/ui';
import type { ListeningAudio } from '../hooks/useListeningAudio';
import type { ListeningSession } from '../hooks/useListeningSession';
import { LEVELS, levelForMilestone, type LevelChoice } from '../model/dialoguePicker';
import { DialogueLineItem } from './DialogueLineItem';
import { QuizPanel } from './QuizPanel';
import styles from './DialogueCard.module.css';

interface Props {
  session: ListeningSession;
  audio: ListeningAudio;
  glossary: Map<string, string>;
  milestone: string | undefined;
  className?: string;
}

/**
 * One dialogue: listen first with the text hidden, answer the questions, then read along, see the new words
 * and say each line back.
 */
export function DialogueCard({ session, audio, glossary, milestone, className }: Props) {
  const { t } = useTranslation('listening');
  const { target } = useLanguage();
  const [hideText, setHideText] = useState(true);
  const [showEnglish, setShowEnglish] = useState(false);
  const { dialogue } = session;
  const veiled = hideText && !session.finished;

  const levelOptions: { value: LevelChoice; label: string }[] = [
    { value: 'auto', label: t('level.auto', { level: levelForMilestone(milestone) }) },
    ...LEVELS.map((level) => ({ value: level, label: level })),
  ];

  return (
    <Card className={`${styles.card} ${className ?? ''}`} aria-label={t('dialogue.label')}>
      <header className={styles.head}>
        <div>
          <h2 className={styles.title} lang={target.code}>
            {dialogue?.title ?? t('dialogue.none')}
          </h2>
          {dialogue && (
            <p className={styles.sub}>
              {t('dialogue.sub', { translation: dialogue.translation, level: dialogue.level, a: dialogue.speakers[0]?.name, b: dialogue.speakers[1]?.name })}
            </p>
          )}
        </div>
        <div className={styles.actions}>
          {dialogue && <Button onClick={() => audio.playAll(dialogue.lines, dialogue.speakers)}>{t('dialogue.playAll')}</Button>}
          {/* Primary until the quiz is done; then "Next dialogue" below is the one thing to do. */}
          <Button
            variant={session.finished ? 'secondary' : 'primary'}
            onClick={() => {
              audio.stop();
              session.next();
            }}
          >
            {t('dialogue.new')}
          </Button>
        </div>
      </header>

      <div className={styles.levels}>
        <Segmented
          label={t('level.label')}
          options={levelOptions}
          value={session.choice}
          onChange={(value) => {
            audio.stop();
            session.chooseLevel(value);
          }}
        />
        <span className={styles.count}>{t('level.count', { heard: session.count.heard, total: session.count.total, level: session.level })}</span>
      </div>

      <div className={styles.toggles}>
        <label className={styles.toggle}>
          <input type="checkbox" checked={hideText} onChange={(e) => setHideText(e.target.checked)} /> {t('dialogue.hideText')}
        </label>
        <label className={styles.toggle}>
          <input type="checkbox" checked={showEnglish} onChange={(e) => setShowEnglish(e.target.checked)} /> {t('dialogue.showEnglish')}
        </label>
      </div>

      {dialogue ? (
        <>
          <ol className={styles.lines}>
            {dialogue.lines.map((line, i) => (
              <DialogueLineItem
                key={`${dialogue.id}-${i}`}
                index={i}
                line={line}
                speaker={dialogue.speakers[line.speaker]?.name ?? ''}
                male={dialogue.speakers[line.speaker]?.voice === 'MALE'}
                veiled={veiled}
                showEnglish={showEnglish}
                playing={audio.playing === `line-${i}`}
                glossary={glossary}
                onPlay={() => audio.playLine(i, line, dialogue.speakers)}
                onStopAudio={audio.stop}
              />
            ))}
          </ol>
          <QuizPanel session={session} onNext={audio.stop} />
        </>
      ) : (
        <p className={styles.sub}>{t('dialogue.empty', { level: session.level })}</p>
      )}
    </Card>
  );
}
