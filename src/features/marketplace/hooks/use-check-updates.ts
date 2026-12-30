import { useState } from 'react';

import { useT } from '@/lib/i18n';
import { toast } from '@/lib/toast';

import { updatePacks } from '@/features/marketplace/api/updates/update-packs';

const FULL_TURN = 1000;

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

export function useCheckUpdates() {
  const t = useT();
  const [checking, setChecking] = useState(false);

  const check = async () => {
    setChecking(true);

    try {
      const [{ updated, waiting, failed }] = await Promise.all([updatePacks(), wait(FULL_TURN)]);

      if (updated) {
        toast(t('marketplace.library.updated', { count: updated }));
      } else if (failed) {
        toast(t('marketplace.library.updates_failed'));
      } else if (!waiting) {
        toast(t('marketplace.library.no_updates'));
      }
    } catch {
      toast(t('marketplace.library.updates_failed'));
    } finally {
      setChecking(false);
    }
  };

  return { checking, check };
}
