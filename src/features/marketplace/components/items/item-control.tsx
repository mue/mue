import { Switch } from '@/components/settings/controls/switch';

import { WidgetControl } from '@/features/custom/components/widget-control';
import { setPackEnabled } from '@/features/marketplace/api/install/pack-enabled';
import { isPackEnabled, useLibrary } from '@/features/marketplace/library';
import { packTitle } from '@/features/marketplace/pack-title';
import { type MarketplaceItem, typeKeys } from '@/features/marketplace/types';
import { SetupControl } from '@/features/setups/components/setup-control';

type Props = { item: MarketplaceItem; onToggle?: (enabled: boolean) => void };

export function ItemControl({ item, onToggle }: Props) {
  const enabled = useLibrary((library) => isPackEnabled(item, library));

  switch (typeKeys[item.type]) {
    case 'preset_settings':
      return <SetupControl pack={item} />;
    case 'widgets':
      return <WidgetControl pack={item} />;
    default:
      return (
        <Switch
          label={packTitle(item)}
          value={enabled}
          onChange={(next) => {
            void setPackEnabled(item, next);
            onToggle?.(next);
          }}
        />
      );
  }
}
