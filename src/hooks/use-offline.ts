import { useSetting } from '@/lib/settings';

export function useOffline() {
  return useSetting('app.offlineMode') || !navigator.onLine;
}
