import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { ScriptSettings, useLanguage, useTarget } from '@/features/language';
import { paths } from '@/shared/config/paths';
import styles from './AppShell.module.css';
import { Backdrop, PhotoCredit } from './Backdrop';
import { HearAWord } from './HearAWord';
import { games, pages, settings, type NavEntry } from './navigation';
import { useMood } from './useMood';

/** On a phone the bottom bar shows these four; the rest open from "More". */
const ON_THE_BAR = new Set<NavEntry['labelKey']>(['today', 'words', 'practice', 'listening']);

/**
 * One nav pill: the page's name in the language being learned ("Uitspraak"), with its name in your own language as
 * the accessible name and the tooltip, so you see the course word every day and still know where it goes.
 */
function NavItem({ entry, className }: { entry: NavEntry; className?: string }) {
  const { t } = useTranslation();
  const target = useTarget();
  const meaning = t(`nav.pages.${entry.labelKey}`);
  const name = target.flavour(entry.flavourKey, meaning);
  return (
    <NavLink
      to={entry.to}
      className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''} ${className ?? ''}`}
      title={name.lang ? meaning : undefined}
      aria-label={target.flavourLabel(entry.flavourKey, meaning)}
      data-more={ON_THE_BAR.has(entry.labelKey) ? undefined : ''}
    >
      <bdi lang={name.lang}>{name.text}</bdi>
    </NavLink>
  );
}

/** WordNomad's mark: a path over a hill toward a star. */
function Mark() {
  return (
    <span className={styles.mark} aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="M4 18c3-7 6-11 8-11s5 4 8 11" />
        <circle cx="12" cy="5" r="1.4" />
      </svg>
    </span>
  );
}

/**
 * The frame around every page: the aurora behind (Backdrop), and on top a floating glass bar: the product, the pages
 * as one row of pills, and on the far side the course flags, the course's script options (Arabic) and Settings.
 * On a phone the pills become a glass tab bar at the bottom: four pages and "More", which opens the rest.
 */
export function AppShell() {
  const { t } = useTranslation();
  const { catalog, pair, setPair } = useLanguage();
  const target = useTarget();
  const mood = useMood(target.code);
  const languageOf = (code: string) => catalog.languages.find((l) => l.code === code);
  const [moreOpen, setMoreOpen] = useState(false);
  // Has the page scrolled? Then the top bar gets its solid strip (see .top::before).
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const [scriptOpen, setScriptOpen] = useState(false);
  const hasScriptOptions = target.rtl || target.dialect !== null;
  const scriptBox = useRef<HTMLDivElement>(null);

  // Clicking anywhere outside the script options closes them.
  useEffect(() => {
    if (!scriptOpen) return;
    const close = (event: globalThis.MouseEvent) => {
      if (!scriptBox.current?.contains(event.target as Node)) setScriptOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [scriptOpen]);

  // Choosing a page on a phone closes "More"; Escape closes whatever is open.
  function closeOnChoice(event: MouseEvent) {
    if ((event.target as HTMLElement).closest('a')) setMoreOpen(false);
  }
  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      setMoreOpen(false);
      setScriptOpen(false);
    }
  }

  return (
    <div className={styles.shell} onKeyDown={closeOnEscape}>
      <Backdrop mood={mood} />

      <header className={styles.top} data-scrolled={scrolled}>
        {/* The logo is the way to Today (no separate Today pill up here); its name says so to screen readers. */}
        <NavLink to={paths.today} end className={({ isActive }) => `${styles.brand} ${isActive ? styles.brandHere : ''}`} aria-label={`${t('brand')}, ${t('nav.pages.today')}`} title={t('nav.pages.today')}>
          <Mark />
          <span className={styles.brandName}>{t('brand')}</span>
        </NavLink>

        <nav id="app-nav" className={`glass ${styles.nav}`} data-open={moreOpen} aria-label={t('nav.label')} onClick={closeOnChoice}>
          {[...pages, ...games].map((entry) => (
            <NavItem key={entry.labelKey} entry={entry} className={entry.labelKey === 'today' ? styles.onBarOnly : undefined} />
          ))}
          <NavItem entry={settings} className={styles.settingsInMore} />
          <button
            type="button"
            className={styles.more}
            aria-expanded={moreOpen}
            aria-controls="app-nav"
            onClick={(e) => {
              e.stopPropagation();
              setMoreOpen((open) => !open);
            }}
          >
            {moreOpen ? t('nav.close') : t('nav.more')}
          </button>
        </nav>

        <div className={styles.end}>
          {/* The course is the scope of everything else: flags only, each named for screen readers and in its tooltip. */}
          <div className={`glass ${styles.courses}`} role="group" aria-label={t('nav.courses')}>
            {catalog.pairs.map((p) => {
              const current = p.source === pair.source && p.target === pair.target;
              const course = languageOf(p.target);
              const name = `${course?.name ?? p.target}, ${t('nav.from', { language: languageOf(p.source)?.name ?? p.source })}`;
              return (
                <button
                  key={`${p.source}>${p.target}`}
                  type="button"
                  className={`${styles.course} ${current ? styles.courseOn : ''}`}
                  aria-pressed={current}
                  aria-label={name}
                  title={name}
                  onClick={() => setPair(p)}
                >
                  <span className={styles.flag} aria-hidden="true">
                    {course?.flagEmoji ?? p.target}
                  </span>
                </button>
              );
            })}
          </div>

          {hasScriptOptions && (
            <div className={styles.scriptBox} ref={scriptBox}>
              <button
                type="button"
                className={`glass ${styles.iconButton}`}
                aria-expanded={scriptOpen}
                aria-controls="script-options"
                aria-label={t('script.open', { language: target.name })}
                title={t('script.open', { language: target.name })}
                onClick={() => setScriptOpen((open) => !open)}
              >
                <span aria-hidden="true" lang={target.code}>
                  {target.rtl ? 'ع' : 'Aa'}
                </span>
              </button>
              {scriptOpen && (
                <div id="script-options" className={`glass ${styles.popover}`}>
                  <ScriptSettings />
                </div>
              )}
            </div>
          )}

          <NavLink
            to={settings.to}
            className={({ isActive }) => `glass ${styles.iconButton} ${styles.settingsLink} ${isActive ? styles.iconOn : ''}`}
            aria-label={target.flavourLabel(settings.flavourKey, t('nav.pages.settings'))}
            title={t('nav.pages.settings')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
            </svg>
          </NavLink>
        </div>
      </header>

      <div className={styles.tools}>
        <HearAWord key={`${pair.source}>${pair.target}`} />
      </div>
      {/* Keyed by the pair: switching language starts every page afresh, so nothing on screen is left from the other one. */}
      <main key={`${pair.source}>${pair.target}`} className={styles.content}>
        <Outlet />
        {/* The photo's credit at the foot of the page, in the flow, so it never covers anything. */}
        <PhotoCredit />
      </main>
    </div>
  );
}
