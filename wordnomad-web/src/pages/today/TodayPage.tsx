import { useTranslation } from 'react-i18next';
import { paths } from '@/shared/config/paths';
import { useTarget } from '@/features/language';
import { computeRhythm, LevelTile, planSession, SayItTile, SlippingTile, TonightCard, totalMinutes, useProgress, useRecentAttempts, WordsTile } from '@/features/today';
import { useWords, useWordStats } from '@/features/words';
import { holidayOn, partOfDay } from '@/shared/lib/moods';
import { ErrorState } from '@/shared/ui';
import styles from './TodayPage.module.css';

/**
 * Today answers one question: what do I do tonight, and how long will it take? So the hero is tonight's session (the
 * greeting as the h1, the minutes, the steps, the one Begin button), and under it four tiles, each one number, one
 * sentence and one small chart: Slipping, Words, Level, Say it.
 *
 * The greeting is in the language you are learning ("Goedenavond"), with its meaning in your own language under it;
 * on a holiday of the course's country it is that day's greeting.
 */
export function TodayPage({ now = new Date() }: { now?: Date }) {
  const { t, i18n } = useTranslation('today');
  const target = useTarget();
  const progress = useProgress();
  const words = useWords();
  const stats = useWordStats();
  const attempts = useRecentAttempts(60);

  const holiday = holidayOn(now, target.code);
  const part = partOfDay(now);
  const key = holiday ? holiday.greeting : (`greeting.${part === 'night' ? 'evening' : part}` as const);
  const meaning: string = t(key as 'greeting.evening');
  const hello = target.flavour(key, meaning);
  const date = now.toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' });

  const queries = [progress, words, stats, attempts];
  const failed = queries.find((q) => q.isError);
  const ready = progress.data && words.data && stats.data && attempts.data;

  let finding = '';
  let session: ReturnType<typeof planSession> = [];
  if (ready) {
    const listenedToday = attempts.data.some((a) => a.mode === 'LISTENING' && new Date(a.attemptedAt).toDateString() === now.toDateString());
    session = planSession({ words: words.data, progress: progress.data, listenedToday, fadingCount: stats.data.fading });
    finding =
      session.length === 0
        ? t('summary.nothingDue')
        : [t('summary.session', { minutes: totalMinutes(session) }), stats.data.fading > 0 ? t('summary.fading', { count: stats.data.fading }) : ''].join(' ').trim();
  }

  const greeting = (
    <>
      <h1 className={styles.greeting} lang={hello.lang}>
        {hello.text}
      </h1>
      <p className={styles.sub}>
        {hello.lang && <span className={styles.meaning}>{meaning} · </span>}
        {date}
      </p>
      {finding && <p className={styles.finding}>{finding}</p>}
    </>
  );

  if (failed) {
    return (
      <div className={styles.page}>
        <section className={`glass ${styles.problem}`}>
          {greeting}
          <ErrorState error={failed.error} onRetry={() => queries.forEach((q) => q.refetch())} />
        </section>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className={styles.page} aria-busy="true" aria-label={t('loading')}>
        <div className={`glass ${styles.skeletonHero}`}>{greeting}</div>
        <div className={styles.tiles}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`glass ${styles.skeleton}`}>
              <span className={styles.bar} style={{ width: '40%' }} />
              <span className={styles.bar} style={{ width: '60%', height: 40 }} />
              <span className={styles.bar} style={{ width: '85%' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const rhythm = computeRhythm(attempts.data.map((a) => a.attemptedAt), now);
  const fadingHref = `${paths.words}?band=fading`;
  return (
    <div className={styles.page}>
      <TonightCard className={styles.tonight} tasks={session} greeting={greeting} />
      <div className={styles.tiles}>
        <SlippingTile words={words.data} fading={stats.data.fading} now={now} to={fadingHref} />
        <WordsTile stats={stats.data} to={paths.words} />
        <LevelTile progress={progress.data} rhythm={rhythm} />
        <SayItTile to={paths.pronunciation} />
      </div>
    </div>
  );
}
