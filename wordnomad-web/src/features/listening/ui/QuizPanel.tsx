import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui';
import type { ListeningSession } from '../hooks/useListeningSession';
import styles from './QuizPanel.module.css';

/** The questions after a dialogue. Each answer is marked at once; the score and "next" appear when all are done. */
export function QuizPanel({ session, onNext }: { session: ListeningSession; onNext: () => void }) {
  const { t } = useTranslation('listening');
  const { dialogue, answers, finished } = session;
  if (!dialogue) return null;

  return (
    <div className={styles.quiz}>
      <div className={styles.score}>
        <span role="status">{finished ? t('quiz.score', { right: session.right, total: dialogue.questions.length }) : t('quiz.intro')}</span>
        {finished ? (
          <Button
            variant="primary"
            onClick={() => {
              onNext();
              session.next();
            }}
          >
            {t('quiz.next')}
          </Button>
        ) : (
          <span className={styles.note}>{t('quiz.textAfter')}</span>
        )}
      </div>
      {dialogue.questions.map((question, qi) => {
        const picked = answers[qi];
        return (
          <fieldset key={qi} className={styles.question}>
            <legend>
              {qi + 1}. {question.question}
            </legend>
            <div className={styles.options}>
              {question.options.map((option, oi) => {
                const mark = picked === undefined ? '' : oi === question.answer ? styles.right : oi === picked ? styles.wrong : '';
                return (
                  <button key={oi} type="button" className={`${styles.option} ${mark}`} disabled={picked !== undefined} onClick={() => session.answer(qi, oi)}>
                    {option}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
