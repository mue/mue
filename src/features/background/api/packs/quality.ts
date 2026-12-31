import { forgetAPIPack, refreshStaleAPIPacks } from '@/features/background/api/packs/pack-cache';
import { getLibrary } from '@/features/marketplace/library';

export const SIZED_PROVIDERS = ['mue', 'unsplash'];

export function renewSizedPacks() {
  getLibrary()
    .installed.filter(({ api_provider = '' }) => SIZED_PROVIDERS.includes(api_provider))
    .forEach(({ id }) => id && forgetAPIPack(id));

  refreshStaleAPIPacks();
}
