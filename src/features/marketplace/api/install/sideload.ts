import { t } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';
import { isRecord } from '@/utils/values/is-record';

import { install } from '@/features/marketplace/api/install/install';
import { installedToast } from '@/features/marketplace/api/install/installed-toast';
import { typeKeys, type MarketplaceItem } from '@/features/marketplace/types';
import { isBackup } from '@/features/settings/api/files/import';
import { postEvent } from '@/features/stats/api/stats';

type Sideload = MarketplaceItem & {
  photos?: { url?: { default?: string }; photographer?: string; location?: string }[];
  quotes?: { quote?: string; author?: string }[];
};

const problemWith = (input: Sideload) => {
  if (isBackup(input)) {
    return 'marketplace.library.sideload.errors.backup';
  }

  if (!input.name) {
    return 'marketplace.library.sideload.errors.no_name';
  }

  if (!input.author) {
    return 'marketplace.library.sideload.errors.no_author';
  }

  if (!(input.type in typeKeys)) {
    return 'marketplace.library.sideload.errors.no_type';
  }

  if (!input.version) {
    return 'marketplace.library.sideload.errors.no_version';
  }

  const photo = input.photos?.[0];

  if (input.type === 'photos' && (!photo?.url?.default || !photo.photographer || !photo.location)) {
    return 'marketplace.library.sideload.errors.invalid_photos';
  }

  const quote = input.quotes?.[0];

  if (input.type === 'quotes' && (!quote?.quote || !quote.author)) {
    return 'marketplace.library.sideload.errors.invalid_quotes';
  }

  return null;
};

function notJson(error: unknown) {
  const line = /line (\d+)/.exec(String(error))?.[1];

  return line
    ? t('marketplace.library.sideload.errors.not_json_line', { line })
    : t('marketplace.library.sideload.errors.not_json');
}

export async function sideload(text: string): Promise<string | null> {
  let input: Sideload;

  try {
    const parsed: unknown = JSON.parse(text);

    input = (isRecord(parsed) ? parsed : {}) as Sideload;
  } catch (error) {
    return notJson(error);
  }

  if (input.type === 'widget') {
    const { receiveWidget } = await import('@/features/custom/api/receive');

    receiveWidget(input, true);
    postEvent('marketplace', 'Sideload');
    return null;
  }

  const problem = problemWith(input);

  if (problem) {
    return t(problem);
  }

  if (input.type === 'settings') {
    setSetupDialog({ kind: 'use', pack: { ...input, id: undefined, sideload: true } });
    return null;
  }

  installedToast(install(input.type, input, { sideload: true }));
  postEvent('marketplace', 'Sideload');
  return null;
}
