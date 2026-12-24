import { getSetting, useSetting } from '@/lib/settings';

export const isOffline = () => getSetting('app.offlineMode') || !navigator.onLine;

export function useOffline() {
  return useSetting('app.offlineMode') || !navigator.onLine;
}
