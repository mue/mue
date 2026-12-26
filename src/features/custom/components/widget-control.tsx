import { navigate } from 'wouter/use-hash-location';

import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';

import { addRecipe, isRecipePack } from '@/features/custom/api/packs';
import { packId } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { findSpace } from '@/features/widgets/editor/moving/push';
import { editorPath } from '@/features/widgets/editor/route';
import { widgetUndo } from '@/features/widgets/editor/undo/undo';

export function WidgetControl({ pack }: { pack: MarketplaceItem }) {
  const t = useT();

  const add = () => {
    if (!isRecipePack(pack)) {
      setSetupDialog({ kind: 'widget', pack });
      return;
    }

    const id = widgetUndo.run(() => addRecipe(packId(pack)));

    findSpace(id);
    navigate(editorPath(id));
  };

  return (
    <span className="relative z-1 flex">
      <Button onClick={add} label={t('setups.add.button')} />
    </span>
  );
}
