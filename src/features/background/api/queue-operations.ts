import { removeRawSetting } from '@/lib/settings';
const QUEUE_KEYS = {
  api: 'imageQueue',
  photo_pack: 'photoPackQueue',
  custom: 'customQueue',
};

export type QueueType = keyof typeof QUEUE_KEYS;

const CLEAR_TRIGGERS: Record<string, QueueType | 'all'> = {
  backgroundType: 'all',
  backgroundAPI: 'api',
  apiCategories: 'api',
  apiQuality: 'api',
  unsplashCollections: 'api',
  backgroundExclude: 'api',
  packInstall: 'photo_pack',
  packUninstall: 'photo_pack',
  customModified: 'custom',
  customDeleted: 'custom',
};

export function clearBackgroundQueues(type: QueueType | 'all' = 'all') {
  try {
    if (type === 'all') {
      for (const key of Object.values(QUEUE_KEYS)) removeRawSetting(key);
    } else if (QUEUE_KEYS[type]) {
      removeRawSetting(QUEUE_KEYS[type]);
    } else {
      console.warn(`Unknown queue type: ${type}`);
    }
  } catch (error) {
    console.error('Failed to clear background queues:', error);
  }
}

export function clearQueuesOnSettingChange(settingName: string) {
  const queueType = CLEAR_TRIGGERS[settingName];
  if (queueType) clearBackgroundQueues(queueType);
  else console.warn(`No queue clearing mapped for setting: ${settingName}`);
}

export function getQueueKey(type: string) {
  return QUEUE_KEYS[type as QueueType] || null;
}

export default { clearBackgroundQueues, clearQueuesOnSettingChange, getQueueKey };
