import { useState } from 'react';
import { useDebouncedCallback } from 'use-debounce';

import { forgetAPIPack, refreshAPIPackCache } from '@/features/background/api/packs/photo-pack-api';
import { getLibrary, updateLibrary, type PackSettings } from '@/features/marketplace/library';

const TYPING_PAUSE = 500;

export function usePackValues(id: string) {
  const [values, setValues] = useState<PackSettings>(() => getLibrary().packSettings[id] ?? {});
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await refreshAPIPackCache(id);
    setRefreshing(false);
  };

  const refreshLater = useDebouncedCallback(refresh, TYPING_PAUSE);

  const save = (key: string, value: string, { instant = false } = {}) => {
    const next = { ...values, [key]: value };

    setValues(next);
    updateLibrary({ packSettings: { ...getLibrary().packSettings, [id]: next } });
    forgetAPIPack(id);

    refreshLater.cancel();

    if (instant) {
      void refresh();
    } else {
      refreshLater();
    }
  };

  return { values, save, refresh, refreshing };
}
