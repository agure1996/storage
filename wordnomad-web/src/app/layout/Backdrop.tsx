import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useTarget } from '@/features/language';
import { useWords } from '@/features/words';
import { appearance } from '@/shared/lib/appearance';
import { LOOK_STYLE, photoFor, photoUrl, usePhotoCredits, type Photo } from '@/shared/lib/backgrounds';
import type { Mood } from '@/shared/lib/moods';
import styles from './Backdrop.module.css';

/** The photo behind the glass: the course's (or its dialect's) place, unless Settings → Appearance → Background is Off. */
export function useBackdropPhoto(): Photo | null {
  const target = useTarget();
  const look = useSyncExternalStore(appearance.subscribe, () => appearance.get().look);
  const credits = usePhotoCredits();
  if (look === 'off') return null;
  return photoFor(credits, target.code, target.dialect?.locale);
}

/**
 * The page behind the glass. Either a photo of the course's country (or its dialect's city), under a
 * soft wash of the page colour so text stays readable; or the aurora: two large blurred colour fields (the mood) and,
 * very faint, your own weakest words in a large italic serif (on a holiday, the day's words). Decorative only: hidden
 * from screen readers and the keyboard. It also draws the SVG filter (#wn-bend) that bends the page behind every glass
 * panel (Chromium; see global.css).
 */
export function Backdrop({ mood }: { mood: Mood }) {
  const target = useTarget();
  const words = useWords();
  const photo = useBackdropPhoto();
  const look = useSyncExternalStore(appearance.subscribe, () => appearance.get().look);
  const style = LOOK_STYLE[look === 'off' ? 'soft' : look];
  const url = photo ? photoUrl(photo) : null;
  const [loaded, setLoaded] = useState<string | null>(null);
  const showing = url !== null && loaded === url;

  // Panels and the page wash read <html data-backdrop>: "photo" makes the glass a little more solid.
  useEffect(() => {
    document.documentElement.dataset.backdrop = showing ? 'photo' : 'aurora';
  }, [showing]);

  const own = (words.data ?? [])
    .slice()
    .sort((a, b) => a.currentScore - b.currentScore)
    .slice(0, 6)
    .map((w) => w.text);
  const shown = mood.holiday?.words ?? own;
  const half = Math.ceil(shown.length / 2);

  return (
    <div className={styles.backdrop} aria-hidden="true" data-photo={showing}>
      <svg className={styles.defs} width="0" height="0" focusable="false">
        <filter id="wn-bend" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves={2} seed={4} result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={34} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <span className={styles.one} />
      <span className={styles.two} />
      {shown.length > 0 && (
        <p className={styles.words} lang={target.code}>
          <span>{shown.slice(0, half).join(' · ')}</span>
          <span>{shown.slice(half).join(' · ')}</span>
        </p>
      )}
      {url && (
        // The look (Settings → Appearance → Background) only changes the photo: its blur and how strongly it shows.
        <span className={styles.photoLayer} style={{ opacity: showing ? style.strength : 0 }}>
          <img key={url} className={styles.photo} src={url} alt="" decoding="async" style={{ filter: style.blur ? `blur(${style.blur}px)` : undefined }} onLoad={() => setLoaded(url)} />
          {style.depth && <img className={`${styles.photo} ${styles.photoDepth}`} src={url} alt="" decoding="async" />}
        </span>
      )}
      <span className={styles.wash} />
    </div>
  );
}

/** The credit for the photo behind the page: title, who took it, the licence. Required by the licences; kept small. */
export function PhotoCredit() {
  const { t } = useTranslation();
  const photo = useBackdropPhoto();
  if (!photo) return null;
  return (
    <p className={styles.credit}>
      <a href={photo.source} target="_blank" rel="noreferrer">
        {t('photos.credit', { title: photo.title, artist: photo.artist })}
      </a>
      {' · '}
      {photo.licenceUrl ? (
        <a href={photo.licenceUrl} target="_blank" rel="noreferrer license">
          {photo.licence}
        </a>
      ) : (
        photo.licence
      )}
    </p>
  );
}
