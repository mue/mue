import { EMBED_CHECK_URL } from '@/config/constants';
import { fetchJSON } from '@/lib/query';
import { getSetting, setSetting } from '@/lib/settings';

import { widgetUndo } from '@/features/widgets/editor/undo/undo';

export type EmbedCheck = 'refused' | 'works' | 'unknown';

const LOCAL_NAMES = /\.(local|localhost|lan|home|internal|intranet|test|home\.arpa)$/;

export function isPublicSite(address: string) {
  const { hostname, port } = new URL(address);

  return !port && /\.[a-z][a-z\d-]*$/.test(hostname) && !LOCAL_NAMES.test(hostname);
}

export async function checkEmbed(scope: string | null): Promise<EmbedCheck> {
  const address = getSetting('embed.url', scope);

  if (!address || getSetting('app.offlineMode') || !isPublicSite(address)) {
    return 'unknown';
  }

  const url = new URL(address);

  url.hash = '';
  url.username = '';
  url.password = '';

  const { refused } = await fetchJSON<{ refused: boolean | null }>(EMBED_CHECK_URL, {
    method: 'POST',
    body: url.href,
  });

  if (refused === null) {
    return 'unknown';
  }

  if (getSetting('embed.url', scope) === address) {
    widgetUndo.amend(() => setSetting('embed.refusedUrl', refused ? address : '', scope));
  }

  return refused ? 'refused' : 'works';
}
