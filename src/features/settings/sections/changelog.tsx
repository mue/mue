import { cn } from 'cn';
import { WifiOffIcon } from 'lucide-react';
import { useRef, useState } from 'react';

import { emptyItems, lateFade, subtitleStyle } from '@/components/classes';
import { EmptyState } from '@/components/ui/empty-state';
import { CHANGELOG_URL } from '@/config/constants';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

const resolve = (theme: string) => {
  return theme === 'auto'
    ? window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
    : theme;
};

export function Changelog() {
  const t = useT();

  const [loading, setLoading] = useState(true);
  const frame = useRef<HTMLIFrameElement>(null);

  const theme = resolve(useSetting('app.theme'));

  const offline = useOffline();

  if (offline) {
    return (
      <EmptyState
        className={emptyItems}
        icon={<WifiOffIcon />}
        title={t('marketplace.offline.title')}
        description={t('marketplace.offline.description')}
      />
    );
  }

  return (
    <div className="relative size-full">
      {loading && (
        <div
          className={cn(
            'flex flex-col items-center gap-[15px] absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2',
            lateFade,
          )}
        >
          <div className="spinner" />
          <span className={subtitleStyle}>{t('app.loading')}</span>
        </div>
      )}

      <iframe
        ref={frame}
        src={`${CHANGELOG_URL}?embed=true&theme=${theme}`}
        onLoad={() => {
          setLoading(false);

          frame.current?.contentWindow?.postMessage(
            { type: 'mue:theme', payload: { theme } },
            new URL(CHANGELOG_URL).origin,
          );
        }}
        className={`size-full border-0 transition-opacity duration-200 ease-in-out ${loading ? 'opacity-0' : 'opacity-100'}`}
        title={t('settings.changelog.frame_title')}
      />
    </div>
  );
}
