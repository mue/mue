import { safeParseJSON } from '@/lib/json-storage';

export class QueueManager<T = unknown> {
  constructor(
    public storageKey: string,
    public targetSize = 3,
  ) {}

  getQueue(): T[] {
    return safeParseJSON<T[]>(this.storageKey, []) ?? [];
  }

  setQueue(queue: T[]) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(queue));
    } catch (error) {
      console.error(`Failed to save queue to ${this.storageKey}:`, error);
      if ((error as Error).name === 'QuotaExceededError') localStorage.removeItem(this.storageKey);
    }
  }

  shift() {
    const queue = this.getQueue();
    if (queue.length === 0) return undefined;
    const item = queue.shift();
    this.setQueue(queue);
    return item;
  }

  push(items: T | T[]) {
    this.setQueue([...this.getQueue(), ...(Array.isArray(items) ? items : [items])]);
  }

  clear() {
    localStorage.removeItem(this.storageKey);
  }

  needsPrefetch() {
    return this.size() < this.targetSize;
  }

  getSpaceNeeded() {
    return Math.max(0, this.targetSize - this.size());
  }

  size() {
    return this.getQueue().length;
  }
}

export const BackgroundQueueManager = QueueManager;

export default QueueManager;
