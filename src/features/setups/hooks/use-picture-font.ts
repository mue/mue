import { useEffect } from 'react';

import { useOffline } from '@/hooks/use-offline';

import { loadFont } from '@/features/settings/api/look/fonts';

export function usePictureFont(family?: string) {
  const offline = useOffline();

  useEffect(() => {
    if (family && !offline) {
      loadFont(family);
    }
  }, [family, offline]);
}
