import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { Card } from '@/shared/ui';
import { SENTENCE_RATE, type ListeningAudio } from '../hooks/useListeningAudio';
import { BuildSentence } from './BuildSentence';
import { PlayChip } from './PlayChip';
import styles from './DrillCard.module.css';

const ROLE_CLASS: Record<Schemas['SentenceRole'], string | undefined> = { VERB: styles.verb, SUBJECT: styles.subject, REST: styles.rest };

/** Where the verb goes: the rules, colour-coded examples to hear, and sentences to build yourself. */
export function WordOrderCard({ guide, audio }: { guide: Schemas['WordOrderGuide']; audio: ListeningAudio }) {
  const { t } = useTranslation('listening');
  const { target } = useLanguage();
  return (
    <Card className={styles.card} title={<span lang={target.code}>{t('wordOrder.title')}</span>} aria-label={t('wordOrder.label')}>
      <div className={styles.row} aria-label={t('wordOrder.legend')}>
        <span className={`${styles.part} ${styles.verb}`}>{t('wordOrder.roles.VERB')}</span>
        <span className={`${styles.part} ${styles.subject}`}>{t('wordOrder.roles.SUBJECT')}</span>
        <span className={`${styles.part} ${styles.rest}`}>{t('wordOrder.roles.REST')}</span>
      </div>
      <ol className={styles.rules}>
        {guide.rules.map((rule) => (
          <li key={rule.rule}>
            <b>{rule.rule}</b> {rule.detail}
          </li>
        ))}
      </ol>
      <ul className={styles.list}>
        {guide.examples.map((example, i) => {
          const sentence = example.parts.map((p) => p.text).join(' ');
          return (
            <li key={example.title} className={styles.example}>
              <span className={styles.exampleTitle}>{example.title}</span>
              <div className={styles.row}>
                {example.parts.map((part, j) => (
                  <span key={j} className={`${styles.part} ${ROLE_CLASS[part.role] ?? ''}`} lang={target.code} title={t(`wordOrder.roles.${part.role}`)}>
                    {part.text}
                  </span>
                ))}
                <PlayChip playing={audio.playing === `example-${i}`} label={t('wordOrder.play', { sentence })} onClick={() => audio.say(`example-${i}`, sentence, SENTENCE_RATE)}>
                  {t('wordOrder.playShort')}
                </PlayChip>
              </div>
              <span className={styles.meaning}>{example.translation}</span>
            </li>
          );
        })}
      </ul>
      <h3 className={styles.subTitle}>{t('wordOrder.build')}</h3>
      <p className={styles.note}>{t('wordOrder.buildNote')}</p>
      {guide.tasks.map((task, i) => (
        <BuildSentence key={task.translation} task={task} onRight={(sentence) => audio.say(`task-${i}`, sentence, SENTENCE_RATE)} />
      ))}
    </Card>
  );
}
