import { useEffect, useEffectEvent, useRef, type RefObject } from 'react';
import { navigate, useHashLocation } from 'wouter/use-hash-location';

import { discoverPath, parseLocation, type DeepLink } from '@/app/router';
import { frameAddress } from '@/features/marketplace/api/frame-address';

type Options = {
  frame: RefObject<HTMLIFrameElement | null>;
  link: DeepLink | undefined;
  category: string;
  query: string;
  onLoad: () => void;
  onTitleChange: (title: string) => void;
};

const linkIn = (address: string) => parseLocation(new URL(address).hash.slice(1));

const samePage = (from: DeepLink, to: DeepLink) => {
  return (
    Boolean(from?.packSettings || to?.packSettings) &&
    from?.itemId === to?.itemId &&
    from?.tab === to?.tab
  );
};

export function useFrameHistory({ frame, link, category, query, onLoad, onTitleChange }: Options) {
  const [path] = useHashLocation();

  const visit = useRef<number>(undefined);

  const claimEntry = (next: DeepLink | undefined) => {
    const listed = next?.category && !next.page && next.category !== 'collections';
    const list = listed ? next.category : 'all';

    visit.current = performance.timeOrigin + performance.now();
    window.history.replaceState({ visit: visit.current, list }, '');
  };

  const claimFirst = useEffectEvent(() => claimEntry(link));

  const move = useEffectEvent(({ oldURL, newURL }: HashChangeEvent) => {
    const next = linkIn(newURL);

    if (next?.tab !== 'discover') {
      return;
    }

    if (!next.itemId && !next.page && !next.collection) {
      onTitleChange('');
    }

    if (samePage(linkIn(oldURL), next)) {
      window.history.replaceState({ ...window.history.state, visit: visit.current }, '');
      return;
    }

    if (oldURL !== newURL && window.history.state?.visit === visit.current) {
      return;
    }

    onLoad();
    frame.current?.contentWindow?.location.replace(
      frameAddress(next.category || 'all', next, query),
    );
    claimEntry(next);
  });

  useEffect(() => {
    claimFirst();
    const change = (event: HashChangeEvent) => move(event);

    window.addEventListener('hashchange', change);

    return () => window.removeEventListener('hashchange', change);
  }, []);

  return (href: string) => {
    const state = window.history.state;
    const listing = href === '/marketplace';
    const section = listing ? state?.list : link?.page ? 'all' : category;
    const next = discoverPath(href, section, link?.collection);

    if (listing) {
      onTitleChange('');
    }

    if (next && next !== path) {
      navigate(next, { replace: true, state });
    }
  };
}
