import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { setupTestI18n } from './i18n';
import { server } from './server';

await setupTestI18n();

// Every request in a test must be answered by a handler in test/handlers.ts.
// An unexpected request fails the test, so no test can ever reach a real server.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  server.events.removeAllListeners();
  cleanup();
  window.localStorage.clear();
});
afterAll(() => server.close());
