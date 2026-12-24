import { widgetAppearance } from '@/features/widgets/appearance';

export const countdownSettings = {
  enabled: false,
  zoom: 100,
  name: '',
  date: '',
  time: '',
  yearly: false,
  style: 'card' as 'card' | 'plain',
  seconds: false,
  after: 'count' as 'count' | 'hide',
  ...widgetAppearance,
};
