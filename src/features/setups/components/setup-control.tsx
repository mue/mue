import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';
import { undoToast } from '@/lib/undo-toast';

import { packId, useLibrary } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { isInUse } from '@/features/setups/api/go-back/backup';
import { goBack } from '@/features/setups/api/go-back/go-back';

export function SetupControl({ pack }: { pack: MarketplaceItem }) {
  const t = useT();
  const inUse = useLibrary((library) => isInUse(library, packId(pack)));

  const back = () => {
    const undo = goBack(pack);

    if (undo) {
      undoToast(t('setups.use.went_back'), undo);
    }
  };

  return (
    <span className="relative z-1 flex">
      {inUse ? (
        <Button onClick={back} label={t('setups.use.stop')} />
      ) : (
        <Button
          onClick={() => setSetupDialog({ kind: 'use', pack })}
          label={t('setups.use.again')}
        />
      )}
    </span>
  );
}
