import type { PackHandler } from '@/features/marketplace/api/types';
import { goBack } from '@/features/setups/api/start-setup';

export const setupHandler: PackHandler = {
  install: () => ({}),
  uninstall: goBack,
};
