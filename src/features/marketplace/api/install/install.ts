import { API_URL } from '@/config/constants';

import { getHandler } from '@/features/marketplace/api/install/handler-registry';
import type { Pack } from '@/features/marketplace/api/install/types';
import { withCurrentName } from '@/features/marketplace/api/updates/renamed-packs';
import {
  getLibrary,
  isSamePack,
  packId,
  updateLibrary,
  withFreeId,
} from '@/features/marketplace/library';

export async function trackDownload(id: string) {
  try {
    await fetch(`${API_URL}/marketplace/item/${id}/download`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.debug('Failed to track download:', error);
  }
}

export function install(
  type: string,
  input: Pack,
  { sideload = false, enabled = true, now = false, switchTo = true } = {},
) {
  const { installed, enabled: enabledPacks } = getLibrary();

  if (installed.some((item) => isSamePack(item, input))) {
    return;
  }

  const pack = withCurrentName(sideload ? withFreeId({ ...input, sideload: true }) : input);

  updateLibrary({
    installed: [...installed, pack],
    enabled: { ...enabledPacks, [packId(pack)]: enabled },
  });

  const { show, waiting } = getHandler(type)?.install(pack, { enabled: enabled && switchTo }) ?? {};

  if (pack.id && !sideload) {
    void trackDownload(pack.id);
  }

  if (now) {
    show?.();
  }

  return waiting && !now ? show : undefined;
}
