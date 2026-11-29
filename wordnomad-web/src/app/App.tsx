import { QueryClientProvider } from '@tanstack/react-query';
import { Suspense, useState } from 'react';
import { RouterProvider } from 'react-router';
import { LanguageProvider } from '@/features/language';
import { createQueryClient } from './queryClient';
import { router } from './router';

/** The whole app: server-data cache, the language pair being studied, then the routes. */
export function App() {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      {/* Interface text loads on first use; nothing is shown until the first words are there (a few ms). */}
      <Suspense fallback={null}>
        <LanguageProvider>
          <RouterProvider router={router} />
        </LanguageProvider>
      </Suspense>
    </QueryClientProvider>
  );
}
