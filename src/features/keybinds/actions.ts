import { toast } from 'sonner';
import { navigate } from 'wouter/use-hash-location';

import { t } from '@/lib/i18n';
import { queryClient } from '@/lib/query';
import { getSetting, settingsStore } from '@/lib/settings';
import {
  requestNewBackground,
  requestNewQuote,
  setKeybindHelp,
  setMaximised,
  setPhotoOpen,
  uiStore,
} from '@/lib/ui';

import { toggleFavourite } from '@/features/background/api/shown/favourite';
import { backgroundState, shownBackground } from '@/features/background/state';
import type { KeybindAction } from '@/features/keybinds/settings';
import { toggleTimer } from '@/features/pomodoro/state';
import { browserLinksQuery, sourceOf } from '@/features/quicklinks/api/browser/browser-links';
import { inShownOrder } from '@/features/quicklinks/api/links/shown-order';
import { followedQuote } from '@/features/quote/api/links';
import { copyQuote, currentQuote, toggleFavouriteQuote } from '@/features/quote/api/quote-actions';
import { quoteSlot, quoteState } from '@/features/quote/state';
import { postEvent } from '@/features/stats/api/stats';
import { isShown } from '@/features/widgets/api/items/read';
import { widgetElement } from '@/features/widgets/editor/measure';
import { editorPath } from '@/features/widgets/editor/route';
import type { WidgetType } from '@/features/widgets/settings';

type Action = { available: () => boolean; run: () => void };

export function targetWidget(type: WidgetType) {
  const state = settingsStore.getState();
  const shown = state.widgets.items.filter((item) => item.type === type && isShown(state, item));
  const pointedAt = shown.find(({ id }) => widgetElement(id)?.matches(':hover'));

  return (pointedAt ?? shown[0])?.id;
}

const onWidget = (type: WidgetType, run: (id: string) => void): Action => ({
  available: () => targetWidget(type) !== undefined,
  run: () => run(targetWidget(type)!),
});

const focusIn = (type: WidgetType, field: string) => {
  return onWidget(type, (id) => {
    const popup = document.querySelector(`[data-widget-popup='${CSS.escape(id)}']`);
    const element = popup ?? widgetElement(id);
    const target = element?.querySelector<HTMLElement>(field);

    if (target) {
      target.focus();
    } else {
      element?.querySelector<HTMLElement>('[aria-haspopup="dialog"]')?.click();
    }
  });
};

function targetQuote() {
  const state = settingsStore.getState();

  const info = state.widgets.items.find(({ id, type }) => {
    return type === 'quoteInfo' && widgetElement(id)?.matches(':hover');
  });

  return (info && followedQuote(state, info.id)) ?? targetWidget('quote');
}

const onQuote = (run: (id: string) => void): Action => ({
  available: () => {
    const id = targetQuote();

    return id !== undefined && currentQuote(id) !== null;
  },
  run: () => run(targetQuote()!),
});

const hasPhoto = () => {
  return getSetting('background.enabled') && getSetting('background.type') !== 'colour';
};

export const KEYBINDS: Record<KeybindAction, Action> = {
  search: focusIn('search', 'input'),
  todo: focusIn('todo', 'form input'),
  notes: focusIn('notes', 'textarea'),
  pomodoro: onWidget('pomodoro', toggleTimer),
  newBackground: {
    available: hasPhoto,
    run: () => {
      if (backgroundState.getState().favourite) {
        toast(t('toasts.background_pinned'));
      } else {
        requestNewBackground();
      }
    },
  },
  favouriteBackground: {
    available: hasPhoto,
    run: async () => {
      const previous = backgroundState.getState().favourite;

      await toggleFavourite(shownBackground.getState().data?.photoInfo ?? {});

      const { favourite } = backgroundState.getState();

      if (favourite === previous) {
        return;
      }

      toast(t(favourite ? 'toasts.background_favourited' : 'toasts.background_unfavourited'));
    },
  },
  photoInformation: {
    available: () => {
      return (
        hasPhoto() &&
        getSetting('background.photoInformation') &&
        getSetting('app.widgetStyle') !== 'legacy' &&
        getSetting('photoInfo.layout') === 'card' &&
        Boolean(shownBackground.getState().data?.photoInfo?.credit)
      );
    },
    run: () => setPhotoOpen(!uiStore.getState().photoOpen),
  },
  maximise: {
    available: () => getSetting('background.enabled'),
    run: () => {
      const { maximised } = uiStore.getState();

      postEvent('feature', maximised ? 'Background unmaximise' : 'Background maximise');
      setMaximised(!maximised, targetWidget('maximise') ?? null);
    },
  },
  newQuote: {
    available: () => targetQuote() !== undefined,
    run: () => {
      if (quoteSlot(quoteState.getState(), targetQuote()!).favourite) {
        toast(t('toasts.quote_pinned'));
      } else {
        requestNewQuote();
      }
    },
  },
  copyQuote: onQuote(copyQuote),
  favouriteQuote: onQuote((id) => {
    toggleFavouriteQuote(id);

    const { favourite } = quoteSlot(quoteState.getState(), id);

    toast(t(favourite ? 'toasts.quote_favourited' : 'toasts.quote_unfavourited'));
  }),
  settings: {
    available: () => true,
    run: () => navigate(window.location.hash.length > 2 ? '/' : '/settings'),
  },
  editLayout: { available: () => true, run: () => navigate(editorPath()) },
  help: {
    available: () => true,
    run: () => setKeybindHelp(!uiStore.getState().keybindHelp),
  },
};

function shownLinks(id: string | null) {
  const source = sourceOf(id);
  const folder = getSetting('quicklinks.bookmarkFolder', id);

  if (source === 'links') {
    return {
      links: getSetting('quicklinks.links', id),
      groups: getSetting('quicklinks.groups', id),
    };
  }

  return (
    queryClient.getQueryData(browserLinksQuery(source, folder).queryKey) ?? {
      links: [],
      groups: [],
    }
  );
}

export function quickLinkAt(index: number) {
  const id = targetWidget('quicklinks');

  if (id === undefined || !getSetting('keybinds.quickLinks')) {
    return null;
  }

  const shown = shownLinks(id);

  const links = inShownOrder(shown.links, shown.groups, getSetting('quicklinks.grouped', id));

  const link = links[index];

  if (!link) {
    return null;
  }

  return () => {
    const anchor = document.createElement('a');

    anchor.href = link.url;

    if (getSetting('quicklinks.newTab', id)) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }

    anchor.click();
  };
}
