import { useEffect } from 'react';

import { useOffline } from '@/hooks/use-offline';

import { loadGoogleFont } from '@/features/settings/api/look/load';

export function usePictureFont(family?: string) {
  const offline = useOffline();

  useEffect(() => {
    if (family && !offline) {
      loadGoogleFont(family, `widgetfont-${family}`);
    }
  }, [family, offline]);
}
