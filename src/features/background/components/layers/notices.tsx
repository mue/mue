import { ImagePlusIcon, ImagesIcon, QuoteIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { appState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { useAbovePhotoInfo } from '@/features/background/hooks/use-above-photo-info';
import { isPackEnabled, useLibrary } from '@/features/marketplace/library';

type NoticeProps = {
  icon: ReactNode;
  title: string;
  description: string;
  button: string;
  to: string;
};

function Notice({ icon, title, description, button, to }: NoticeProps) {
  return (
    <div className="glass flex items-center gap-4 px-4 py-3 page-fade">
      <span className="shrink-0 text-[22px]">{icon}</span>

      <div className="flex flex-col gap-0.5">
        <span className="text-[15px] font-medium">{title}</span>
        <span className="text-[13px] text-glass-muted">{description}</span>
      </div>

      <button
        type="button"
        className="cursor-pointer rounded-[10px] border-0 bg-glass-foreground/8 px-4 py-2 text-[14px] font-medium text-inherit transition-colors duration-150 hover:bg-glass-foreground/16 focus-visible:ring-2 focus-visible:ring-glass-foreground"
        onClick={() => navigate(to)}
      >
        {button}
      </button>
    </div>
  );
}

function usePacksMissing() {
  const library = useLibrary((state) => state);
  const installing = useStore(appState, (state) => state.defaultPacksPending);
  const offline = useSetting('app.offlineMode');

  const hasEnabled = (type: string) => {
    return library.installed.some((item) => item.type === type && isPackEnabled(item, library));
  };

  return {
    photos: !installing && !offline && !hasEnabled('photos'),
    quotes: !installing && !offline && !hasEnabled('quotes'),
  };
}

export function Notices({ customEmpty }: { customEmpty: boolean }) {
  const t = useT();

  const photoSource = useSetting('background.type');
  const quoteSource = useSetting('quote.type');
  const quoteShown = useSetting('quote.enabled');
  const missing = usePacksMissing();
  const bottom = useAbovePhotoInfo();

  const noPhotoPacks = photoSource === 'photo_pack' && missing.photos;
  const noQuotePacks = quoteShown && quoteSource === 'quote_pack' && missing.quotes;

  if (!customEmpty && !noPhotoPacks && !noQuotePacks) {
    return null;
  }

  return (
    <div className="absolute bottom-4 left-4 z-1 flex flex-col gap-2" style={{ bottom }}>
      {customEmpty && (
        <Notice
          icon={<ImagePlusIcon />}
          title={t('background.widget.no_images.title')}
          description={t('background.widget.no_images.description')}
          button={t('background.widget.no_images.button')}
          to="/settings/background/source"
        />
      )}

      {noPhotoPacks && (
        <Notice
          icon={<ImagesIcon />}
          title={t('background.widget.no_packs.title')}
          description={t('background.widget.no_packs.description')}
          button={t('background.widget.no_packs.button')}
          to="/discover/photo_packs"
        />
      )}

      {noQuotePacks && (
        <Notice
          icon={<QuoteIcon />}
          title={t('quote.widget.no_packs.title')}
          description={t('quote.widget.no_packs.description')}
          button={t('quote.widget.no_packs.button')}
          to="/discover/quote_packs"
        />
      )}
    </div>
  );
}
