import { cn } from 'cn';
import { WifiOffIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { emptyItems, subtitleStyle } from '@/components/classes';
import { Header } from '@/components/settings/header';
import { EmptyState } from '@/components/ui/empty-state';
import { CHANGELOG_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

const origin = new URL(CHANGELOG_URL).origin;
const readyTimeout = 1000;

const resolve = (theme: string) => {
  return theme === 'auto'
    ? window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
    : theme;
};

export function Changelog() {
  const t = useT();

  const offline = useOffline();
  const theme = resolve(useSetting('app.theme'));

  const [src] = useState(() => `${CHANGELOG_URL}?embed=true&theme=${theme}`);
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
        { type: 'marketplace:config', payload: { theme } },
        origin,
      );
    }
  }, [ready, theme]);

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
        className={cn(
          'pointer-events-none absolute inset-0 grid place-items-center transition-[opacity,visibility] duration-300 ease-out',
          ready && 'invisible opacity-0',
        )}
      >
        <div className="flex flex-col items-center gap-[15px]">
          <div className="spinner" />
          <span className={subtitleStyle}>{t('app.loading')}</span>
        </div>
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
