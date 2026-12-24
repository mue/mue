import { StickyNoteIcon } from 'lucide-react';

import { notesSettings } from '@/features/notes/settings';
import { defineWidget } from '@/features/widgets/define';

export const notesWidget = defineWidget({
  icon: StickyNoteIcon,
  title: 'notes.settings.title',
  about: 'notes.settings.about',
  sample: (t) => ({ text: t('notes.settings.sample') }),
  category: 'text',
  kind: 'card',
  place: { anchor: 'top-right', x: 16, y: 80 },
  resizableWidth: true,
  defaults: notesSettings,
  sharing: {
    zoom: 'look',
    show: 'look',
    keepOpen: 'look',
    hover: 'look',
    name: 'content',
    id: 'private',
    text: 'private',
    pinned: 'private',
    others: 'private',
  },
  choices: { show: ['page', 'button'] },
  nameOf: ({ name }) => name,
});
