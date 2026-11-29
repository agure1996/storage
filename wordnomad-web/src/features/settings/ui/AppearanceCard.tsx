import { useSyncExternalStore, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { useTarget } from '@/features/language';
import { appearance, SIZES, systemPrefersDark, type Size, type Transparency } from '@/shared/lib/appearance';
import { LOOK_STYLE, PHOTO_LOOKS, photoFor, photoUrl, usePhotoCredits } from '@/shared/lib/backgrounds';
import { moodFor, palettesFor, type Palette, type ThemeChoice } from '@/shared/lib/moods';
import { Card, Segmented } from '@/shared/ui';
import { SettingRow } from './SettingRow';
import styles from './Settings.module.css';

/** A palette as a swatch: its ground with its two colour fields, through the same CSS as the mood swatch. */
const swatchStyle = (palette: Palette) => ({ '--ground': palette.ground, '--aurora-1': palette.aurora1, '--aurora-2': palette.aurora2 }) as CSSProperties;

/**
 * How the app looks, one setting per row: what it looks like right now first, then the theme (auto follows the
 * computer and goes dark at night), the colours (the time of day's, or a palette of the course's country), photos
 * behind the glass, and glass or solid panels.
 */
export function AppearanceCard({ id }: { id?: string }) {
  const { t } = useTranslation();
  const target = useTarget();
  const current = useSyncExternalStore(appearance.subscribe, appearance.get);
  const now = new Date();
  const mood = moodFor({ now, course: target.code, choice: current.theme, systemDark: systemPrefersDark(), palette: current.palette });
  const timeOfDay = moodFor({ now, course: target.code, choice: current.theme, systemDark: systemPrefersDark() });
  const palettes = palettesFor(target.code);
  const holiday = mood.holiday ? target.flavour(mood.holiday.greeting, '') : null;
  const credits = usePhotoCredits();
  const photo = photoFor(credits, target.code, target.dialect?.locale);
  const pickedId = palettes.some((x) => x.id === current.palette) ? current.palette : 'auto';

  return (
    <Card id={id} title={t('theme.label')} aria-label={t('theme.label')}>
      <div className={styles.preview}>
        <span className={styles.swatch} aria-hidden="true" />
        <span>
          <span className={styles.label}>{t('theme.mood')}</span>
          <span style={{ display: 'block' }}>
            {holiday?.text ? (
              <bdi lang={holiday.lang}>{holiday.text}</bdi>
            ) : (
              `${mood.picked ? t(`theme.palettes.${mood.picked.id}` as 'theme.palettes.delft') : t(`theme.moods.${mood.part}`)} · ${mood.theme === 'dark' ? t('theme.dark') : t('theme.light')}`
            )}
          </span>
        </span>
      </div>

      <SettingRow label={t('theme.size')} hint={t('theme.sizeHint')}>
        <Segmented<string>
          label={t('theme.size')}
          value={String(current.size)}
          onChange={(size) => appearance.set({ size: Number(size) as Size })}
          options={SIZES.map((size) => ({ value: String(size), label: `${Math.round(size * 100)}%` }))}
        />
      </SettingRow>

      <SettingRow label={t('theme.theme')} hint={t('theme.autoHint')}>
        <Segmented<ThemeChoice>
          label={t('theme.theme')}
          value={current.theme}
          onChange={(theme) => appearance.set({ theme })}
          options={[
            { value: 'auto', label: t('theme.auto') },
            { value: 'light', label: t('theme.light') },
            { value: 'dark', label: t('theme.dark') },
          ]}
        />
      </SettingRow>

      <SettingRow label={t('theme.palette')} hint={t('theme.paletteHint')} wide>
        <div className={styles.palettes} role="radiogroup" aria-label={t('theme.palette')}>
          {[{ id: 'auto', colours: timeOfDay.palette }, ...palettes.map((x) => ({ id: x.id, colours: x[mood.theme] }))].map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={pickedId === x.id} className={styles.paletteChoice} onClick={() => appearance.set({ palette: x.id })}>
              <span className={styles.swatch} style={swatchStyle(x.colours)} aria-hidden="true" />
              <span>{x.id === 'auto' ? t('theme.paletteAuto') : t(`theme.palettes.${x.id}` as 'theme.palettes.delft')}</span>
            </button>
          ))}
        </div>
      </SettingRow>

      <SettingRow label={t('theme.photos')} hint={photo ? t('theme.photosHint') : t('theme.photosNone')} wide>
        <div className={styles.looks} role="radiogroup" aria-label={t('theme.photos')}>
          {PHOTO_LOOKS.map((look) => {
            const style = look === 'off' ? null : LOOK_STYLE[look];
            return (
              <button
                key={look}
                type="button"
                role="radio"
                aria-checked={current.look === look}
                disabled={!photo && look !== 'off'}
                className={styles.lookChoice}
                onClick={() => appearance.set({ look })}
              >
                {/* A small picture of the look: this course's photo (or the colours, for Off) under a strip of glass. */}
                <span className={styles.lookThumb} aria-hidden="true">
                  {style && photo ? (
                    <>
                      <img src={photoUrl(photo)} alt="" style={{ opacity: style.strength, filter: style.blur ? `blur(${style.blur / 3}px)` : undefined }} />
                      {style.depth && <img src={photoUrl(photo)} alt="" className={styles.lookDepth} style={{ opacity: style.strength }} />}
                    </>
                  ) : (
                    <span className={styles.swatch} />
                  )}
                  <span className={styles.lookGlass} />
                </span>
                <span className={styles.lookName}>{t(`theme.looks.${look}`)}</span>
                <span className={styles.lookLine}>{t(`theme.looks.${look}Line`)}</span>
              </button>
            );
          })}
        </div>
      </SettingRow>
      {photo && (
        <p className={styles.hint}>
          {t('theme.photoNow', { title: photo.title, artist: photo.artist, licence: photo.licence })}{' '}
          <a href={photo.source} target="_blank" rel="noreferrer">
            {t('theme.photoSource')}
          </a>
        </p>
      )}

      <SettingRow label={t('theme.glass')} hint={t('theme.glassHint')}>
        <Segmented<Transparency>
          label={t('theme.glass')}
          value={current.glass}
          onChange={(glass) => appearance.set({ glass })}
          options={[
            { value: 'full', label: t('theme.glassFull') },
            { value: 'reduced', label: t('theme.glassReduced') },
          ]}
        />
      </SettingRow>
    </Card>
  );
}
