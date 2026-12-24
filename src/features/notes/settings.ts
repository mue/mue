import { widgetAppearance } from '@/features/widgets/appearance';

export type Note = { id: string; text: string; pinned: boolean };

export const notesSettings = {
  enabled: false,
  zoom: 100,
  show: 'page' as 'page' | 'button',
  keepOpen: false,
  hover: false,
  name: '',
  id: '',
  text: '',
  pinned: false,
  others: [] as Note[],
  ...widgetAppearance,
};
