import EventBus from '@/lib/eventbus';

export function showReminder() {
  localStorage.setItem('showReminder', 'true');
  EventBus.emit('showReminder');
}
