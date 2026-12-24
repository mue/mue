import { Group } from '@/components/settings/group';
import { useT } from '@/lib/i18n';

import { Items } from '@/features/marketplace/components/items';
import { SuggestedPacks } from '@/features/marketplace/components/suggested-packs';
import type { MarketplaceItem } from '@/features/marketplace/types';

type Props = {
  packs: MarketplaceItem[];
  onUninstall: (pack: MarketplaceItem) => void;
  onSettings: (pack: MarketplaceItem) => void;
  onOpen: (pack: MarketplaceItem) => void;
};

export function SourceSection({ packs, onUninstall, onSettings, onOpen }: Props) {
  const t = useT();

  return (
    <>
      <Group title={t('background.settings.installed_packs')} />

      <Items items={packs} onOpen={onOpen} onUninstall={onUninstall} onSettings={onSettings} />

      <SuggestedPacks category="photo_packs" />
    </>
  );
}
