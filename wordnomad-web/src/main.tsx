import { polyfillCountryFlagEmojis } from 'country-flag-emoji-polyfill';
import flagFont from 'country-flag-emoji-polyfill/dist/TwemojiCountryFlags.woff2?url';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { setupI18n } from './shared/i18n';
import { applyAppearance } from './shared/lib/appearance';
import { installKeepAwake } from './shared/lib/audioWake';
import './shared/styles/global.css';

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html must contain <div id="root">');
}
// Dark or light, and the look, as chosen in Settings (before the first paint, so nothing flashes).
applyAppearance();
// Windows has no flag emoji (🇳🇱 shows as "NL"): there, a small flags-only font is added, served by the app itself.
polyfillCountryFlagEmojis('Twemoji Country Flags', flagFont);
// Keeps Bluetooth headphones from sleeping between sentences and cutting off their start (see audioWake).
installKeepAwake();
void setupI18n();
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
