import { publicSiteOf, type SetupWidget } from '@mue/widget-kit/setup';

import { googleAppIcon } from '@/features/quicklinks/api/icons/google-apps';
import type { QuickLink } from '@/features/quicklinks/api/types';
import { membersOf } from '@/features/setups/api/format/members';
import { completeSettings } from '@/features/setups/api/read/clean';

const ICON_FINDER = 'icons.duckduckgo.com';

export const siteOf = (address: unknown) => {
  return publicSiteOf(String(address ?? ''))?.replace(/^www\./, '');
};

const iconSites = ({ url, icon, iconType }: QuickLink) => {
  if (iconType === 'auto') {
    return googleAppIcon(url) ? [] : [siteOf(url), ICON_FINDER];
  }

  return iconType === 'custom_url' ? [siteOf(icon)] : [];
};

export function sitesIn(widgets: SetupWidget[]) {
  const sites = membersOf(widgets).flatMap((widget) => {
    const settings = widget.settings ? completeSettings(widget) : {};

    switch (widget.type) {
      case 'embed':
        return [siteOf(settings.url)];
      case 'quicklinks':
        return ((settings.links ?? []) as QuickLink[]).flatMap(iconSites);
      default:
        return [];
    }
  });

  return [...new Set(sites.filter((site) => site !== undefined))];
}

export function feedsIn(widgets: SetupWidget[]) {
  return membersOf(widgets).flatMap(({ type, settings }) => {
    const feeds = type === 'news' ? ((settings?.feeds ?? []) as { url: string }[]) : [];

    return feeds.flatMap(({ url }) => siteOf(url) ?? []);
  });
}
