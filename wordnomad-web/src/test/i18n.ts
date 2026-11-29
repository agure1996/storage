import type { Resource } from 'i18next';
import { setupI18n } from '@/shared/i18n';

/** Every en-GB locale file, loaded up front so screens render in one pass and tests can use the real wording. */
const files = import.meta.glob<Record<string, unknown>>('../shared/i18n/locales/en-GB/*.json', { eager: true, import: 'default' });

export function setupTestI18n() {
  const namespaces = Object.fromEntries(Object.entries(files).map(([path, json]) => [path.split('/').pop()!.replace('.json', ''), json]));
  return setupI18n({ 'en-GB': namespaces } as Resource);
}
