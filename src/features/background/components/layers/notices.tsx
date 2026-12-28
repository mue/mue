import { buttonStyles, iconButtonStyles } from '@mue/ui/button';
import { ImagePlusIcon, ImagesIcon, PackagePlusIcon, QuoteIcon, XIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { navigate, useHashLocation } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { appState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

import { isPackEnabled, useLibrary } from '@/features/marketplace/library';

type Notice = { id: string; icon: ReactNode; title: string; button: string; to: string };

function PinnedToast({ id, icon, title, button, to, onClose }: Notice & { onClose: () => void }) {
  const t = useT();

  useEffect(() => {
    toast(title, {
      id,
      icon,
      duration: Infinity,
      dismissible: false,
      closeButton: false,
      className: 'pinned-toast min-[601px]:w-[420px]! min-[601px]:-ms-8',
      cancel: (
        <button type="button" className={buttonStyles({ size: 'sm' })} onClick={() => navigate(to)}>
          {button}
        </button>
      ),
      action: (
        <button
          type="button"
          aria-label={t('common.actions.close')}
          className={iconButtonStyles({ variant: 'ghost', size: 'sm' })}
          onClick={onClose}
        >
          <XIcon />
        </button>
      ),
    });
  });

  useEffect(() => {
    return () => {
      toast.dismiss(id);
    };
  }, [id]);

  return null;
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

function useUncovered() {
  const [path] = useHashLocation();
  const dialogs = useStore(uiStore, (state) => state.dialogs);
  const maximised = useStore(uiStore, (state) => state.maximised);

  return path === '/' && dialogs === 0 && !maximised;
}

export function Notices({ customEmpty }: { customEmpty: boolean }) {
  const t = useT();
  const photoSource = useSetting('background.type');
  const quoteSource = useSetting('quote.type');
  const quoteShown = useSetting('quote.enabled');
  const missing = usePacksMissing();
  const uncovered = useUncovered();

  const [closed, setClosed] = useState<string[]>([]);

  const noPhotoPacks = photoSource === 'photo_pack' && missing.photos;
  const noQuotePacks = quoteShown && quoteSource === 'quote_pack' && missing.quotes;
  const noPacks = noPhotoPacks && noQuotePacks;

  const notices: Notice[] = [];
  const button = t('toasts.discover_more');

  if (customEmpty) {
    notices.push({
      id: 'no-images',
      icon: <ImagePlusIcon />,
      title: t('background.widget.no_images.title'),
      button: t('background.widget.no_images.button'),
      to: '/settings/background/source',
    });
  }

  if (noPacks) {
    notices.push({
      id: 'no-packs',
      icon: <PackagePlusIcon />,
      title: t('background.widget.no_packs.title_with_quotes'),
      button,
      to: '/discover/all',
    });
  } else if (noPhotoPacks) {
    notices.push({
      id: 'no-photo-packs',
      icon: <ImagesIcon />,
      title: t('background.widget.no_packs.title'),
      button,
      to: '/discover/photo_packs',
    });
  } else if (noQuotePacks) {
    notices.push({
      id: 'no-quote-packs',
      icon: <QuoteIcon />,
      title: t('quote.widget.no_packs.title'),
      button,
      to: '/discover/quote_packs',
    });
  }

  return notices
    .filter(({ id }) => uncovered && !closed.includes(id))
    .map((notice) => (
      <PinnedToast
        key={notice.id}
        {...notice}
        onClose={() => setClosed((ids) => [...ids, notice.id])}
      />
    ));
}
