import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { shuffle } from '@/shared/lib/random';
import { Button } from '@/shared/ui';
import { checkOrder, tilesOf, type OrderCheck, type Tile } from '../model/wordOrder';
import styles from './DrillCard.module.css';

/** Tap the shuffled words in order to build the sentence; tap a placed word to send it back. */
export function BuildSentence({ task, onRight }: { task: Schemas['WordOrderTask']; onRight: (sentence: string) => void }) {
  const { t } = useTranslation('listening');
  const { target } = useLanguage();
  const [bank, setBank] = useState<Tile[]>(() => shuffle(tilesOf(task.words)));
  const [placed, setPlaced] = useState<Tile[]>([]);
  const [result, setResult] = useState<OrderCheck | null>(null);

  const move = (tile: Tile, toAnswer: boolean) => {
    setResult(null);
    if (toAnswer) {
      setBank((b) => b.filter((x) => x.id !== tile.id));
      setPlaced((p) => [...p, tile]);
    } else {
      setPlaced((p) => p.filter((x) => x.id !== tile.id));
      setBank((b) => [...b, tile]);
    }
  };

  const check = () => {
    const outcome = checkOrder(placed, task.words);
    setResult(outcome);
    if (outcome === 'right') onRight(task.words.join(' '));
  };

  const reset = () => {
    setBank(shuffle(tilesOf(task.words)));
    setPlaced([]);
    setResult(null);
  };

  return (
    <div className={styles.build} role="group" aria-label={task.translation}>
      <span className={styles.meaning}>{task.translation}</span>
      <div className={styles.answer} aria-label={t('wordOrder.yourSentence')} lang={target.code}>
        {placed.map((tile) => (
          <button key={tile.id} type="button" className={styles.tile} onClick={() => move(tile, false)}>
            {tile.word}
          </button>
        ))}
      </div>
      <div className={styles.row} aria-label={t('wordOrder.words')} lang={target.code}>
        {bank.map((tile) => (
          <button key={tile.id} type="button" className={styles.tile} onClick={() => move(tile, true)}>
            {tile.word}
          </button>
        ))}
      </div>
      <div className={styles.row}>
        <Button onClick={check}>{t('wordOrder.check')}</Button>
        <Button variant="ghost" onClick={reset}>
          {t('wordOrder.reset')}
        </Button>
        {result && (
          <span role="status" className={result === 'right' ? styles.ok : styles.no}>
            {t(`wordOrder.result.${result}`)}
          </span>
        )}
      </div>
    </div>
  );
}
