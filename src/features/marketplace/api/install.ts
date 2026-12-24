import { API_URL } from '@/config/constants';

import { getHandler } from '@/features/marketplace/api/handler-registry';
import { withCurrentName } from '@/features/marketplace/api/renamed-packs';
import type { Pack } from '@/features/marketplace/api/types';
import { getLibrary, packId, updateLibrary } from '@/features/marketplace/library';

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
  { sideload = false, enabled = true, now = false } = {},
) {
  const { installed, enabled: enabledPacks } = getLibrary();

  const duplicate = (item: Pack) => {
    return (input.id !== undefined && item.id === input.id) || item.name === input.name;
  };

  if (installed.some(duplicate)) {
    return;
  }

  const pack = withCurrentName(sideload ? { ...input, sideload: true } : input);

  updateLibrary({
    installed: [...installed, pack],
    enabled: { ...enabledPacks, [packId(pack)]: enabled },
  });

  const { show, waiting } = getHandler(type)?.install(pack, { enabled }) ?? {};

  if (pack.id && !sideload) {
    void trackDownload(pack.id);
  }

  if (now) {
    show?.();
  }

  return waiting && !now ? show : undefined;
}
