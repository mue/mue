import EventBus from 'utils/eventbus';

export function showReminder() {
  localStorage.setItem('showReminder', 'true');
  EventBus.emit('showReminder');
}
