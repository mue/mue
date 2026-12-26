import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { browser } from 'wxt/browser';

import { useSetting } from '@/lib/settings';

import {
  allowSource,
  browserLinksQuery,
  canAskBrowser,
  type LinkSource,
} from '@/features/quicklinks/api/browser/browser-links';

export function useLinks() {
  const client = useQueryClient();
  const chosen = useSetting('quicklinks.source');
  const folder = useSetting('quicklinks.bookmarkFolder');
  const links = useSetting('quicklinks.links');
  const groups = useSetting('quicklinks.groups');

  const source: LinkSource = canAskBrowser() ? chosen : 'links';
  const { data } = useQuery(browserLinksQuery(source, folder));
  const allowed = data?.allowed ?? false;

  useEffect(() => {
    if (source !== 'bookmarks' || !allowed) {
      return;
    }

    const refresh = () => void client.invalidateQueries({ queryKey: ['browser-links'] });
    const { onCreated, onChanged, onRemoved, onMoved } = browser.bookmarks;
    const events = [onCreated, onChanged, onRemoved, onMoved];

    events.forEach((event) => event.addListener(refresh));

    return () => events.forEach((event) => event.removeListener(refresh));
  }, [source, allowed, client]);

  if (source === 'links') {
    return { links, groups, allow: null };
  }

  const allow = async () => {
    if (await allowSource(source)) {
      await client.invalidateQueries({ queryKey: ['browser-links'] });
    }
  };

  return {
    links: data?.links ?? [],
    groups: data?.groups ?? [],
    allow: data && !data.allowed ? allow : null,
  };
}
