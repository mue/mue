import { cn } from 'cn';
import { WifiOffIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { useStore } from 'zustand';

import { emptyItems, pageScroll } from '@/components/classes';
import { EmptyState } from '@/components/ui/empty-state';
import { useOffline } from '@/hooks/use-offline';
import { appState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';

import type { DeepLink } from '@/app/router';
import { Page } from '@/features/main-modal/components/page';
import { frameAddress } from '@/features/marketplace/api/frame-address';
import { DiscoverSkeleton } from '@/features/marketplace/components/discover/discover-skeleton';
import { Lightbox } from '@/features/marketplace/components/items/lightbox';
import { PackSettings } from '@/features/marketplace/components/settings/pack-settings';
import { useFrameHistory } from '@/features/marketplace/hooks/use-frame-history';
import { useFrameLoading } from '@/features/marketplace/hooks/use-frame-loading';
import { useFrameMessages } from '@/features/marketplace/hooks/use-frame-messages';
import { packFromPath } from '@/features/marketplace/pack-path';
import { useFrameLook } from '@/features/settings/api/theme/use-frame-look';

type Props = {
  category: string;
  link: DeepLink | undefined;
  onTitleChange: (title: string) => void;
};

export function DiscoverFrame({ category, link, onTitleChange }: Props) {
  const t = useT();
  const offline = useOffline();
  const preview = useStore(appState, (state) => state.showWelcome);
  const { theme } = useFrameLook();

  const frame = useRef<HTMLIFrameElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  const query = `${preview ? '&preview=true' : ''}&theme=${theme}&features=widgets,themes,heading`;
  const [src] = useState(() => frameAddress(category, link, query));

  const settingsId = link?.packSettings && link.itemId ? packFromPath(link.itemId) : null;

  const { loading, start, loaded, ready } = useFrameLoading();

  const follow = useFrameHistory({
    frame,
    link,
    category,
    query,
    onLoad: start,
    onTitleChange,
  });

  useFrameMessages({
    frame,
    onReady: ready,
    onNavigate: follow,
    onPhoto: setPhoto,
    onTitleChange,
  });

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
    <div className="relative min-h-0 flex-1 md:ps-4">
      <Lightbox img={photo} onClose={() => setPhoto(null)} />

      {loading && !settingsId && (
        <DiscoverSkeleton
          item={Boolean(link?.itemId)}
          themes={category === 'themes'}
          featured={['all', 'photo_packs'].includes(category)}
        />
      )}

      <iframe
        ref={frame}
        src={src}
        onLoad={loaded}
        title={t('marketplace.title')}
        inert={settingsId !== null}
        className={cn(
          'block size-full border-0 transition-opacity duration-200 ease-in-out',
          (loading || settingsId) && 'opacity-0',
        )}
      />

      <div className={cn(pageScroll, 'absolute inset-0', !settingsId && 'hidden')}>
        <Page
          path={settingsId}
          className="box-border flex min-h-full w-full max-w-[860px] flex-col gap-6 pb-6"
        >
          {settingsId && <PackSettings id={settingsId} />}
        </Page>
      </div>
    </div>
  );
}
