import { StickyNoteIcon } from 'lucide-react';

import { notesSettings } from '@/features/notes/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/registry/define-widget';

export const notesWidget = defineWidget({
  icon: StickyNoteIcon,
  title: 'notes.settings.title',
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
    ...appearanceSharing,
  },
  choices: { show: ['page', 'button'], ...appearanceChoices },
  nameOf: ({ name }) => name,
});
