import { beforeEach, describe, expect, it } from 'vitest';
import { QueueManager } from '@/lib/background-queue';
import { clearQueuesOnSettingChange } from '@/features/background/api/queue-operations';
import { clearSettings, getRawSetting, setRawSetting } from '@/lib/settings';

beforeEach(() => clearSettings());

describe('QueueManager', () => {
  it('fills to its target size and hands items out in order', () => {
    const queue = new QueueManager<number>('imageQueue', 3);
    expect(queue.shift()).toBeUndefined();
    expect(queue.getSpaceNeeded()).toBe(3);
    queue.push([1, 2]);
    queue.push(3);
    expect(queue.needsPrefetch()).toBe(false);
    expect(queue.shift()).toBe(1);
    expect(queue.getQueue()).toEqual([2, 3]);
    queue.clear();
    expect(queue.size()).toBe(0);
  });
});

describe('clearQueuesOnSettingChange', () => {
  it('clears only the queues the setting affects', () => {
    for (const key of ['imageQueue', 'photoPackQueue', 'customQueue']) setRawSetting(key, '[1]');
    clearQueuesOnSettingChange('packInstall');
    expect(getRawSetting('photoPackQueue')).toBeNull();
    expect(getRawSetting('imageQueue')).toBe('[1]');
    clearQueuesOnSettingChange('backgroundType');
    expect(getRawSetting('imageQueue')).toBeNull();
    expect(getRawSetting('customQueue')).toBeNull();
  });
});
