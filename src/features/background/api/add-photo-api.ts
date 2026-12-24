import { install } from '@/features/marketplace/api/install';
import { getLibrary } from '@/features/marketplace/library';

export const isNameTaken = (name: string) => {
  return getLibrary().installed.some((pack) => pack.name === name);
};

export function addPhotoAPI(name: string, endpoint: string) {
  return install(
    'photos',
    {
      id: `photo-api-${Date.now().toString(36)}`,
      name,
      type: 'photos',
      api_enabled: true,
      api_provider: 'custom',
      api_endpoint: endpoint,
    },
    { sideload: true },
  );
}
