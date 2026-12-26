import { Skeleton } from '@mue/ui/skeleton';
import { cn } from 'cn';
import { WifiOffIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { emptyItems, lateFade } from '@/components/classes';
import { Header } from '@/components/settings/header';
import { EmptyState } from '@/components/ui/empty-state';
import { CHANGELOG_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';

import { useFrameLook } from '@/features/settings/api/theme/use-frame-look';

const origin = new URL(CHANGELOG_URL).origin;
const readyTimeout = 1000;

function ChangelogSkeleton() {
  return (
    <div className={cn('mx-auto flex max-w-3xl flex-col gap-8 px-6 pt-10', lateFade)}>
      <Skeleton className="h-15 w-2/3" />

      <div className="flex flex-col gap-3">
        <Skeleton className="h-6" />
        <Skeleton className="h-6 w-3/5" />
      </div>

      <Skeleton className="h-4 w-64 max-w-full" />
      <Skeleton className="mt-4 aspect-[16/9]" />
    </div>
  );
}

export function Changelog() {
  const t = useT();

  const offline = useOffline();
  const look = useFrameLook();

  const [src] = useState(() => `${CHANGELOG_URL}?embed=true&theme=${look.theme}`);
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const receive = ({ source, origin: sender, data }: MessageEvent) => {
      if (
        sender === origin &&
        source === frame.current?.contentWindow &&
        data?.type === 'marketplace:ready'
      ) {
        setReady(true);
      }
    };

    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);

  useEffect(() => {
    if (!loaded) {
      return;
    }

    const timer = setTimeout(() => setReady(true), readyTimeout);

    return () => clearTimeout(timer);
  }, [loaded]);

  useEffect(() => {
    if (ready) {
      frame.current?.contentWindow?.postMessage(
        { type: 'marketplace:config', payload: look },
        origin,
      );
    }
  }, [ready, look]);

  const header = <Header title={t('settings.changelog.title')} />;

  if (offline) {
    return (
      <>
        {header}

        <EmptyState
          className={emptyItems}
          icon={<WifiOffIcon />}
          title={t('marketplace.offline.title')}
          description={t('marketplace.offline.description')}
        />
      </>
    );
  }

  return (
    <div className="relative size-full">
      {header}

      <div
        role="status"
        aria-label={t('app.loading')}
        className={cn(
          'pointer-events-none absolute inset-0 overflow-hidden transition-[opacity,visibility] duration-300 ease-out',
          ready && 'invisible opacity-0',
        )}
      >
        <ChangelogSkeleton />
      </div>

      <iframe
        ref={frame}
        src={src}
        onLoad={() => setLoaded(true)}
        className={cn(
          'block size-full border-0 transition-opacity duration-300 ease-out',
          !ready && 'opacity-0',
        )}
        title={t('settings.changelog.frame_title')}
      />
    </div>
  );
}
