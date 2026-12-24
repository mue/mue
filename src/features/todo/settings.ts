import { widgetAppearance } from '@/features/widgets/appearance';

export type TodoItem = { id?: string; value: string; done: boolean };

export const todoSettings = {
  enabled: false,
  zoom: 100,
  show: 'page' as 'page' | 'button',
  keepOpen: false,
  hover: false,
  name: '',
  items: [] as TodoItem[],
  hideCompleted: false,
  ...widgetAppearance,
};
