import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

/**
 * Architecture rules: imports point one way, app → pages → features → shared.
 *   - shared knows nothing about features, pages or the app;
 *   - a feature uses other features only through their public index ('@/features/words'), never their folders;
 *   - pages compose features and shared; the app wires pages into routes.
 * Breaking a rule is a lint error, so the structure can't quietly erode.
 */
const deepFeatureImport = {
  group: ['@/features/*/*'],
  message: "Import a feature from its index ('@/features/words'), not from inside it.",
};

export default tseslint.config(
  { ignores: ['dist', 'src/shared/api/schema.d.ts'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ['@/features/*', '@/pages/*', '@/app/*', '@/test/*'], message: 'shared/ must not depend on features, pages, the app or test helpers.' }] }],
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [deepFeatureImport, { group: ['@/pages/*', '@/app/*'], message: 'Features must not depend on pages or the app.' }] }],
    },
  },
  {
    files: ['src/pages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [deepFeatureImport, { group: ['@/app/*'], message: 'Pages must not depend on the app shell.' }] }],
    },
  },
);
