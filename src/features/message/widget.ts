import { MessageSquareTextIcon } from 'lucide-react';

import { messageSettings } from '@/features/message/settings';
import { defineWidget } from '@/features/widgets/define';

const hasMessage = (messages: unknown) => {
  return (messages as string[] | undefined)?.some((message) => message.trim()) ?? false;
};

export const messageWidget = defineWidget({
  icon: MessageSquareTextIcon,
  title: 'message.settings.title',
  category: 'text',
  resizableWidth: true,
  defaults: messageSettings,
  sharing: { zoom: 'look', messages: 'content' },
  lists: { messages: '' },
  startsEmpty: ({ messages }) => !hasMessage(messages),
});
