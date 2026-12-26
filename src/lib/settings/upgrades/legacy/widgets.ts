import type { Flat } from '@/lib/settings/upgrades/legacy/keys';
import { parseList } from '@/lib/settings/upgrades/legacy/parse';
import { withoutButtons } from '@/lib/settings/upgrades/navbar';

import { embedSettings } from '@/features/widgets/embed/embed-widget';
import { widgetSettings, type WidgetItem } from '@/features/widgets/settings';

type LegacyEmbed = {
  key: string;
  id?: string;
  name: string;
  url: string;
  position?: string;
  renderAbove?: boolean;
};

const EMBED_CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;

function upgradeEmbed(embed: LegacyEmbed): WidgetItem {
  const anchor =
    embed.position === 'center'
      ? null
      : (EMBED_CORNERS.find((corner) => corner === embed.position) ?? 'top-right');

  return {
    id: `embed-${embed.key}`,
    type: 'embed',
    position: anchor && { anchor, x: 20, y: 20 },
    width: anchor ? 300 : 800,
    height: 400,
    settings: {
      ...embedSettings,
      name: embed.name,
      url: embed.url,
      renderAbove: embed.renderAbove ?? false,
      elementId: embed.id || embed.key,
    },
  };
}

export function upgradeWidgets(flat: Flat): WidgetItem[] {
  const order = parseList<string>(flat.order);
  const embeds = parseList<LegacyEmbed>(flat.customWidgets);

  const rank = ({ id }: WidgetItem) => {
    const index = order.indexOf(id);

    return index === -1 ? order.length : index;
  };

  return [
    ...withoutButtons(widgetSettings.items).toSorted((a, b) => rank(a) - rank(b)),
    ...embeds.map(upgradeEmbed),
  ];
}
