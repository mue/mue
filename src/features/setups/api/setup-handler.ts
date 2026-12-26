import type { PackHandler } from '@/features/marketplace/api/install/types';
import { goBack } from '@/features/setups/api/apply/start-setup';

export const setupHandler: PackHandler = {
  install: () => ({}),
  uninstall: goBack,
};
