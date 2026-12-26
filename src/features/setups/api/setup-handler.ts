import type { PackHandler } from '@/features/marketplace/api/install/types';
import { goBack } from '@/features/setups/api/go-back/go-back';

export const setupHandler: PackHandler = {
  install: () => ({}),
  uninstall: goBack,
};
