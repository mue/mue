import { publicSiteOf, type SetupWidget } from '@mue/widget-kit/setup';

import type { QuickLink } from '@/features/quicklinks/api/types';
import { completeSettings } from '@/features/setups/api/clean';
import { membersOf } from '@/features/setups/api/describe';

const ICON_FINDER = 'icon.horse';

export const siteOf = (address: unknown) => {
  return publicSiteOf(String(address ?? ''))?.replace(/^www\./, '');
};

const iconSite = ({ icon, iconType }: QuickLink) => {
  return iconType === 'auto' ? ICON_FINDER : iconType === 'custom_url' ? siteOf(icon) : undefined;
};

export function sitesIn(widgets: SetupWidget[]) {
  const sites = membersOf(widgets).flatMap((widget) => {
    const settings = widget.settings ? completeSettings(widget) : {};

    switch (widget.type) {
      case 'embed':
        return [siteOf(settings.url)];
      case 'quicklinks':
        return ((settings.links ?? []) as QuickLink[]).map(iconSite);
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
