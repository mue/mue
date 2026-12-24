import { MessageSquareTextIcon } from 'lucide-react';

import { messageSettings } from '@/features/message/settings';
import { appearanceChoices, appearanceSharing } from '@/features/widgets/appearance';
import { defineWidget } from '@/features/widgets/define';

const hasMessage = (messages: unknown) => {
  return (messages as string[] | undefined)?.some((message) => message.trim()) ?? false;
};

export const messageWidget = defineWidget({
  icon: MessageSquareTextIcon,
  title: 'message.settings.title',
  about: 'message.settings.about',
  sample: (t) => ({ messages: [t('message.settings.sample')] }),
  category: 'text',
  resizableWidth: true,
  choices: appearanceChoices,
  boxed: true,
  defaults: messageSettings,
  sharing: { zoom: 'look', messages: 'content', ...appearanceSharing },
  lists: { messages: '' },
  complete: (settings) => ({
    ...settings,
    messages: (settings.messages as string[]).filter((message) => message.trim()),
  }),
  startsEmpty: ({ messages }) => !hasMessage(messages),
});
