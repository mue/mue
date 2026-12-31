import { TooltipProvider } from '@mue/ui/tooltip';
import { QueryClientProvider } from '@tanstack/react-query';
import { LucideProvider } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from 'react-error-boundary';

import { initI18n } from '@/lib/i18n';
import { isReloading, reloadWhenOutdated, reopenDialogs } from '@/lib/loading/reload-after-update';
import { queryClient } from '@/lib/query';
import { initSettings } from '@/lib/settings/init';
import { startSync } from '@/lib/settings/sync/start-sync';

import { App } from '@/app/app';
import { CriticalError } from '@/app/critical-error';
import { recallBlurs } from '@/features/background/api/first-paint/first-paint';
import { adoptPackQuality } from '@/features/background/api/packs/adopt-quality';
import { applyLook } from '@/features/settings/api/look/apply-look';
import { preloadWidgets } from '@/features/widgets/registry/preload';

import '@/styles/fonts.css';
import '@/styles/tailwind.css';
import '@/styles/base.css';

reloadWhenOutdated();
recallBlurs();

const root = createRoot(document.getElementById('root')!);

(async () => {
  try {
    await initSettings();
    await startSync();
    adoptPackQuality();
    await Promise.all([initI18n(), preloadWidgets()]);
    applyLook();
    reopenDialogs();

    root.render(
      <ErrorBoundary
        fallbackRender={({ error }) => (isReloading() ? null : <CriticalError error={error} />)}
      >
        <QueryClientProvider client={queryClient}>
          <LucideProvider size="1em">
            <TooltipProvider delayDuration={300}>
              <App />
            </TooltipProvider>
          </LucideProvider>
        </QueryClientProvider>
      </ErrorBoundary>,
    );
  } catch (error) {
    console.error('Failed to start Mue:', error);
    root.render(<CriticalError error={error} />);
  }
})();
