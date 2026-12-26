import { removeUses } from '@/features/custom/api/packs';
import type { PackHandler } from '@/features/marketplace/api/install/types';

export const widgetPackHandler: PackHandler = {
  install: () => ({}),
  uninstall: removeUses,
};
