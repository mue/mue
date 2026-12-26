import type { StyledSection } from '@/features/widgets/registry/registry';

export const PARTS: Record<StyledSection, readonly string[]> = {
  greeting: ['text'],
  time: ['clock', 'period', 'face', 'name', 'difference'],
  date: ['text'],
  message: ['text'],
  quote: ['text'],
  quoteInfo: ['card', 'name', 'title'],
  weather: ['card', 'icon', 'temperature', 'feels-like', 'place', 'details', 'forecast'],
  search: ['box', 'input', 'button', 'answer'],
  quicklinks: ['links', 'link', 'name', 'folder', 'group'],
  notes: ['card', 'title', 'input'],
  todo: ['card', 'title', 'item'],
  countdown: ['card', 'title', 'amount', 'text'],
  pomodoro: ['card', 'title', 'time'],
  news: ['card', 'title', 'story'],
  custom: ['card', 'title'],
  photoInfo: ['card', 'title', 'credit'],
};
