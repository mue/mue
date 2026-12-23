import { ListChecksIcon } from 'lucide-react';

import { todoSettings } from '@/features/todo/settings';
import { defineWidget } from '@/features/widgets/define';

export const todoWidget = defineWidget({
  icon: ListChecksIcon,
  title: 'todo.settings.title',
  category: 'text',
  kind: 'card',
  place: { anchor: 'top-left', x: 16, y: 80 },
  resizableWidth: true,
  defaults: todoSettings,
  sharing: { zoom: 'look', name: 'content', items: 'private', hideCompleted: 'look' },
  nameOf: ({ name }) => name,
});
