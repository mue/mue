import { useRef, useState } from 'react';
import { MdOutlineWifiOff } from 'react-icons/md';
import { CHANGELOG_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { emptyItems, emptyMessage, subtitleStyle } from '@/components/classes';

const resolve = (theme: string) =>
  theme === 'auto'
    ? window.matchMedia?.('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
    : theme;

export function Changelog() {
  const t = useT();
  const [loading, setLoading] = useState(true);
  const frame = useRef<HTMLIFrameElement>(null);
  const theme = resolve(useSetting('app.theme'));
  const offline = useSetting('app.offlineMode') || navigator.onLine === false;

  if (offline) {
    return (
      <div className={emptyItems}>
        <div className={emptyMessage}>
          <MdOutlineWifiOff />
          <h1>{t('marketplace.offline.title')}</h1>
          <p className="description">{t('marketplace.offline.description')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative size-full">
      {loading && (
        <div className="flex flex-col items-center gap-[15px] absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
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

export default Changelog;
