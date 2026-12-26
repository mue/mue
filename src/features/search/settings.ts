import { widgetAppearance } from '@/features/widgets/appearance';

export const searchSettings = {
  enabled: true,
  zoom: 100,
  voice: false,
  focus: false,
  placeholder: '',
  button: true,
  sums: false,
  newTab: false,
  engine: 'browser',
  customUrl: '',
  ...widgetAppearance,
};
