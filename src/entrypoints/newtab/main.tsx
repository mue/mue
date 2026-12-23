import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initSettings } from '@/lib/settings/init';
import { startSync } from '@/lib/settings/sync';
import { initI18n } from '@/lib/i18n';
import { queryClient } from '@/lib/query';
import { ErrorBoundary } from 'react-error-boundary';
import { CriticalError } from '@/app/critical-error';
import { router } from '@/app/router';

import '@/styles/tailwind.css';
import '@/styles/base.css';
import '@/styles/vendor.css';
import 'react-toastify/dist/ReactToastify.css';

const root = createRoot(document.getElementById('root')!);

(async () => {
  try {
    await initSettings();
    await startSync();
    await initI18n();

    root.render(
      <ErrorBoundary FallbackComponent={CriticalError}>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider delayDuration={0}>
            <RouterProvider router={router} />
          </TooltipProvider>
        </QueryClientProvider>
      </ErrorBoundary>,
    );
  } catch (error) {
    console.error('Failed to start Mue:', error);
    root.render(<div>Failed to load application. Please refresh.</div>);
  }
})();
