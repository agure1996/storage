import { Fragment, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useTarget } from '@/features/language';
import { ButtonLink } from '@/shared/ui';
import { totalMinutes, type SessionTask } from '../model/plan';
import styles from './TonightCard.module.css';

/**
 * Tonight: the hero of Today and the answer to the screen's question (what do I do tonight, and how long will it
 * take?). The greeting (the page's h1, passed in), tonight's minutes as the largest figure, the one primary button,
 * then the minutes as a track split into its steps at their true lengths, each step's words under its piece.
 */
export function TonightCard({ className, tasks, greeting }: { className?: string; tasks: SessionTask[]; greeting: ReactNode }) {
  const { t } = useTranslation('today');
  const navigate = useNavigate();
  const lang = useTarget().code;
  const minutes = totalMinutes(tasks);
  const first = tasks[0];

  function words(task: SessionTask): { title: string; detail: ReactNode } {
    switch (task.kind) {
      case 'rescue':
        return {
          title: t('session.rescue.title', { count: task.count }),
          // Each course word is isolated (<bdi>), so Arabic words keep their order inside an English sentence.
          detail: (
            <>
              {task.named.map((word, i) => (
                <Fragment key={word}>
                  {i > 0 && ', '}
                  <bdi lang={lang}>{word}</bdi>
                </Fragment>
              ))}
              {task.rest > 0 && ` ${t('session.rescue.andMore', { rest: task.rest })}`}
            </>
          ),
        };
      case 'skill':
        return { title: task.label, detail: task.nextLevel ? t('session.skill.towardLevel', { level: task.nextLevel, value: task.value }) : task.value };
      case 'new-words':
        return { title: t('session.newWords.title'), detail: task.nextLevel ? t('session.newWords.towardLevel', { level: task.nextLevel, value: task.value }) : task.value };
      case 'listen':
        return { title: t('session.listen.title'), detail: t('session.listen.detail') };
    }
  }

  return (
    <section className={`glass ${styles.card} ${className ?? ''}`} aria-labelledby="tonight-title">
      <header className={styles.head}>
        <div className={styles.hello}>{greeting}</div>
        {tasks.length > 0 && (
          <p className={styles.total}>
            <span className={styles.figure}>{minutes}</span>
            <span className={styles.unit}>{t('session.minutesUnit')}</span>
          </p>
        )}
        {first && (
          <ButtonLink
            href={first.href}
            variant="primary"
            size="lg"
            className={styles.begin}
            onClick={(e) => {
              if (!first.href.startsWith('/')) return;
              e.preventDefault();
              void navigate(first.href);
            }}
          >
            {t('startSession')}
          </ButtonLink>
        )}
      </header>

      <h2 id="tonight-title" className="visually-hidden">
        {t('session.title')}
      </h2>
      {tasks.length === 0 ? (
        <p className={styles.empty}>{t('session.empty')}</p>
      ) : (
        <>
          {/* Tonight's minutes as one track: each step at its true length, the next one in full colour. */}
          <div className={styles.strip} role="img" aria-label={t('session.strip', { minutes })}>
            {tasks.map((task, index) => (
              <span key={task.id} className={`${styles.piece} ${index === 0 ? styles.next : ''}`} style={{ flexGrow: task.minutes }} />
            ))}
          </div>
          {/* Each step under its piece of the track, as wide as its minutes (with a floor, so short steps stay readable). */}
          <ol className={styles.list}>
            {tasks.map((task, index) => {
              const { title, detail } = words(task);
              return (
                <li key={task.id} style={{ flexGrow: task.minutes }}>
                  <TaskLink className={`${styles.task} ${index === 0 ? styles.taskNext : ''}`} href={task.href}>
                    <span className={styles.taskTitle}>
                      {title} <span className={`figure ${styles.minutes}`}>· {t('session.minutes', { minutes: task.minutes })}</span>
                    </span>
                    <span className={styles.detail}>{detail}</span>
                  </TaskLink>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}

/** A route in this app is a client-side link; a classic page is an ordinary link. */
function TaskLink({ href, ...rest }: { href: string; className?: string; children: ReactNode }) {
  return href.startsWith('/') ? <Link to={href} {...rest} /> : <a href={href} {...rest} />;
}
