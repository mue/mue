import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import * as Sentry from '@sentry/react';
import { TooltipProvider } from '@/components/ui/tooltip';
import variables from '@/config/variables';
import { initSettings, startSync } from '@/lib/settings';
import { initI18n } from '@/lib/i18n';
import { migrateAPIUsersToPhotoPacks } from '@/lib/migrations';
import { ErrorBoundary } from '@/app/error-boundary';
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

    migrateAPIUsersToPhotoPacks();

    Sentry.init({
      dsn: variables.constants.SENTRY_DSN,
      defaultIntegrations: false,
    });

    root.render(
      <ErrorBoundary>
        <TooltipProvider delayDuration={0}>
          <RouterProvider router={router} />
        </TooltipProvider>
      </ErrorBoundary>,
    );
  } catch (error) {
    console.error('Failed to initialize translations:', error);
    root.render(<div>Failed to load application. Please refresh.</div>);
  }
})();
