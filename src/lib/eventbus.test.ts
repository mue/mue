import { afterEach, describe, expect, it, vi } from 'vitest';
import EventBus from '@/lib/eventbus';

afterEach(() => EventBus.removeAllListeners());

describe('EventBus', () => {
  it('delivers emitted data until the listener is removed', () => {
    const callback = vi.fn();
    EventBus.on('refresh', callback);
    EventBus.emit('refresh', 'quote');
    EventBus.off('refresh', callback);
    EventBus.emit('refresh', 'clock');
    expect(callback).toHaveBeenCalledExactlyOnceWith('quote');
    expect(EventBus.getListeners('refresh')).toEqual([]);
  });

  it('runs once listeners a single time', () => {
    const callback = vi.fn();
    EventBus.once('modal', callback);
    EventBus.emit('modal', 'openMainModal');
    EventBus.emit('modal', 'openMainModal');
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('runs prepended listeners first', () => {
    const order: string[] = [];
    EventBus.on('refresh', () => order.push('on'));
    EventBus.prepend('refresh', () => order.push('prepend'));
    EventBus.emit('refresh');
    expect(order).toEqual(['prepend', 'on']);
    expect(EventBus.eventNames()).toEqual(['refresh']);
  });
});
