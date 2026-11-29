import { createBrowserRouter, Navigate } from 'react-router';
import { TodayPage } from '@/pages/today/TodayPage';
import { paths } from '@/shared/config/paths';
import { AppShell } from './layout/AppShell';

/**
 * Every route of the app. A page is one file under src/pages; the shell (sidebar, phone menu) wraps them all.
 * Today is in the main bundle (it's the first page you see); every other page is downloaded the first time you
 * open it (`lazy`), which keeps the first load small.
 */
export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to={paths.today} replace /> },
      { path: paths.today, element: <TodayPage /> },
      { path: paths.words, lazy: async () => ({ Component: (await import('@/pages/words/WordsPage')).WordsPage }) },
      { path: paths.practice, lazy: async () => ({ Component: (await import('@/pages/practice/PracticePage')).PracticePage }) },
      { path: paths.pronunciation, lazy: async () => ({ Component: (await import('@/pages/pronunciation/PronunciationPage')).PronunciationPage }) },
      { path: paths.listening, lazy: async () => ({ Component: (await import('@/pages/listening/ListeningPage')).ListeningPage }) },
      { path: paths.conversation, lazy: async () => ({ Component: (await import('@/pages/conversation/ConversationPage')).ConversationPage }) },
      { path: paths.crossword, lazy: async () => ({ Component: (await import('@/pages/crossword/CrosswordPage')).CrosswordPage }) },
      { path: paths.wordSearch, lazy: async () => ({ Component: (await import('@/pages/word-search/WordSearchPage')).WordSearchPage }) },
      { path: paths.settings, lazy: async () => ({ Component: (await import('@/pages/settings/SettingsPage')).SettingsPage }) },
      { path: '*', element: <Navigate to={paths.today} replace /> },
    ],
  },
]);
