import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { AppearanceCard, MicrophoneCard, SpeakersCard } from '@/features/settings';
import { appearance } from '@/shared/lib/appearance';
import styles from './SettingsPage.module.css';
import { PageHeader } from '../PageHeader';

const SECTIONS = ['appearance', 'sound', 'microphone'] as const;
type Section = (typeof SECTIONS)[number];

/**
 * Settings for this computer, one section at a time: Appearance, Sound, Microphone. The menu on the left stays where
 * it is; choosing a section swaps the panel beside it, so the page itself never scrolls. A section taller than the
 * window scrolls inside its own panel. The chosen section is in the address (?section=microphone).
 */
export function SettingsPage() {
  const { t } = useTranslation('settings');
  const [params, setParams] = useSearchParams();
  const asked = params.get('section') as Section | null;
  const section: Section = asked && SECTIONS.includes(asked) ? asked : 'appearance';
  const panel = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);

  // The panel gets the window's height from where it starts, less whatever sits below it (the page's bottom padding),
  // so only it scrolls (if it must), never the page.
  const size = useSyncExternalStore(appearance.subscribe, () => appearance.get().size);
  useLayoutEffect(() => {
    const measure = () => {
      const el = panel.current;
      if (!el) return;
      // Measured on screen, then turned into the page's own units, which the app's zoom (Settings → Size) scales.
      const zoom = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
      const box = el.getBoundingClientRect();
      const below = document.documentElement.scrollHeight - (box.bottom / zoom + window.scrollY);
      setRoom(Math.max(320, window.innerHeight / zoom - (box.top / zoom + window.scrollY) - Math.max(0, below)));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [size]);

  function choose(next: Section) {
    setParams((p) => {
      const copy = new URLSearchParams(p);
      copy.set('section', next);
      return copy;
    }, { replace: true });
    panel.current?.scrollTo?.({ top: 0 });
  }

  return (
    <div className={styles.page}>
      <PageHeader flavourKey="nav.settings" fallback={t('title')} subtitleKey="settings" subtitle={t('subtitle')} />
      <div className={styles.layout}>
        <nav className={`glass ${styles.index}`} aria-label={t('sections.label')}>
          {SECTIONS.map((id) => (
            <button key={id} type="button" className={styles.entry} aria-current={section === id ? 'page' : undefined} onClick={() => choose(id)}>
              <span className={styles.entryName}>{t(`sections.${id}`)}</span>
              <span className={styles.entryHint}>{t(`sections.${id}Hint`)}</span>
            </button>
          ))}
        </nav>
        <div ref={panel} className={styles.panel} style={room ? { maxHeight: `${Math.floor(room)}px` } : undefined}>
          {section === 'appearance' && <AppearanceCard id="appearance" />}
          {section === 'sound' && <SpeakersCard id="sound" />}
          {section === 'microphone' && <MicrophoneCard id="microphone" />}
        </div>
      </div>
    </div>
  );
}
