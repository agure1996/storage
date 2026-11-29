import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { Card, Segmented } from '@/shared/ui';
import type { Pronunciation } from '../hooks/usePronunciation';
import styles from './GuideTable.module.css';

type Tense = Schemas['VerbTense']['tense'];

/** Present and past of a few key verbs. Tap a form to hear it with its pronoun ("jij bent"). */
export function VerbTables({ verbs, tenses, player, className }: { verbs: Schemas['Verb'][]; tenses: Schemas['VerbTense'][]; player: Pronunciation; className?: string }) {
  const { t } = useTranslation('pronunciation');
  const { target } = useLanguage();
  const [tense, setTense] = useState<Tense>(tenses[0]?.tense ?? 'PRESENT');
  const table = tenses.find((x) => x.tense === tense) ?? tenses[0];
  if (!table) return null;
  const title = (
    <>
      {t('verbs.title')} <span lang={target.code}>{verbs.map((v) => v.infinitive).join(', ')}</span>
    </>
  );
  return (
    <Card className={[styles.card, className ?? ''].join(' ').trim()} title={title} aria-label={t('verbs.title')}>
      <Segmented<Tense> label={t('verbs.tense')} value={tense} onChange={setTense} options={tenses.map((x) => ({ value: x.tense, label: t(`verbs.${x.tense}`) }))} />
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>{t('verbs.who')}</th>
              {verbs.map((v) => (
                <th key={v.infinitive}>
                  <span lang={target.code}>{v.infinitive}</span> · {v.meaning}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.who}>
                <td>
                  <b lang={target.code}>{row.who}</b>
                  <span className={styles.meaning}>{row.meaning}</span>
                </td>
                {row.forms.map((form, k) => (
                  <td key={verbs[k]?.infinitive ?? k}>
                    <button
                      type="button"
                      className={`${styles.play} ${verbs[k]?.irregular ? styles.irregular : ''}`}
                      lang={target.code}
                      aria-label={t('hear', { text: `${row.spoken} ${form}` })}
                      onClick={() => player.playPart(`${row.spoken} ${form}`)}
                    >
                      {form}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.note}>{table.note}</p>
    </Card>
  );
}
