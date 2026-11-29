import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import { pairKey, readLocal, writeLocal } from '@/shared/lib/storage';
import { Button, Card, ProgressBar } from '@/shared/ui';
import { todaysGoals, type Goal } from '../model/goals';
import styles from './GoalsCard.module.css';

interface Props {
  className?: string;
  answersToday: number;
  fadingWords: number;
  listenedToday: boolean;
  now: Date;
}

/** Today's goals: one row each, a bar only where there is a count. XP is a small local reward; claims reset every day. */
export function GoalsCard({ className, answersToday, fadingWords, listenedToday, now }: Props) {
  const { t } = useTranslation('today');
  const { pair } = useLanguage();
  // Claims are per language: finishing today's Arabic goals doesn't claim the Dutch ones.
  const storageKey = pairKey(`wordnomad.claimed.${now.toISOString().slice(0, 10)}`, pair);
  const [claimed, setClaimed] = useState<string[]>(() => (readLocal(storageKey) ?? '').split(',').filter(Boolean));
  const goals = todaysGoals({ answersToday, fadingWords, listenedToday });
  const xp = goals.filter((g) => claimed.includes(g.id)).reduce((sum, g) => sum + g.xp, 0);

  function claim(id: string) {
    const next = [...claimed, id];
    setClaimed(next);
    writeLocal(storageKey, next.join(','));
  }

  function words(goal: Goal): { title: string; status: string } {
    switch (goal.id) {
      case 'answers':
        return { title: t('goals.answers.title', { target: goal.target }), status: t('goals.answers.status', { done: goal.done, target: goal.target }) };
      case 'fading':
        return { title: t('goals.fading.title'), status: goal.complete ? t('goals.fading.done') : t('goals.fading.status', { count: goal.fading }) };
      case 'listen':
        return { title: t('goals.listen.title'), status: goal.complete ? t('goals.listen.done') : t('goals.listen.status') };
    }
  }

  return (
    <Card className={className} title={t('goals.title')} aside={t('goals.xpToday', { xp })} aria-label={t('goals.title')}>
      <ul className={styles.list}>
        {goals.map((goal) => {
          const isClaimed = claimed.includes(goal.id);
          const { title, status } = words(goal);
          return (
            <li key={goal.id} className={styles.goal}>
              <div className={styles.row}>
                <span className={styles.title}>{title}</span>
                {goal.complete && !isClaimed ? (
                  <Button className={styles.claim} onClick={() => claim(goal.id)}>
                    {t('goals.claim', { xp: goal.xp })}
                  </Button>
                ) : (
                  <span className={isClaimed ? styles.claimed : goal.complete ? styles.done : styles.status}>{isClaimed ? t('goals.claimed', { xp: goal.xp }) : status}</span>
                )}
              </div>
              {/* Only a count has a ratio to draw; the other goals are done or not, and their status says which. */}
              {goal.id === 'answers' && <ProgressBar value={goal.progress} tone={goal.complete ? 'right' : 'action'} label={`${title}: ${status}`} />}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
