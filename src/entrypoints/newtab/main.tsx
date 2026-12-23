import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import * as Sentry from '@sentry/react';
import { TooltipProvider } from '@/components/ui/tooltip';
import variables from '@/config/variables';
import { getRawSetting, initSettings, startSync } from '@/lib/settings';
import { initTranslations, loadTranslationWithFallback } from '@/lib/i18n/translations';
import { migrateAPIUsersToPhotoPacks } from '@/lib/migrations';
import { ErrorBoundary } from '@/app/error-boundary';
import { router } from '@/app/router';

import '@/styles/tailwind.css';
import '@/styles/base.css';
import '@/styles/vendor.css';
import 'react-toastify/dist/ReactToastify.css';

declare global {
  interface Window {
    t: (text: string, values?: Record<string, string | number>) => string | undefined;
  }
}

const root = createRoot(document.getElementById('root')!);

(async () => {
  try {
    await initSettings();
    await startSync();

    const languagecode = getRawSetting('language') || 'en_GB';
    const language = initTranslations(
      languagecode,
      await loadTranslationWithFallback(languagecode),
    );
    variables.language = language;
    variables.languagecode = languagecode;

    document.documentElement.lang = languagecode.replace('_', '-');

    window.t = (text, values) => language.getMessage(variables.languagecode, text, values || {});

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
