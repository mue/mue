import { publicSiteOf } from '@mue/widget-kit/setup';
import { AppWindowIcon } from 'lucide-react';

import { defineWidget } from '@/features/widgets/registry/define-widget';

export const embedSettings = {
  name: '',
  url: '',
  refusedUrl: '',
  renderAbove: false,
  elementId: '',
};

export const embedWidget = defineWidget({
  icon: AppWindowIcon,
  title: 'embed.settings.title',
  about: 'embed.settings.about',
  category: 'custom',
  size: { width: 400, height: 300 },
  resizableWidth: true,
  resizableHeight: true,
  defaults: embedSettings,
  sharing: {
    name: 'content',
    url: 'content',
    refusedUrl: 'private',
    renderAbove: 'private',
    elementId: 'private',
  },
  complete: (settings) => ({
    ...settings,
    url: publicSiteOf(String(settings.url)) ? settings.url : '',
    renderAbove: false,
  }),
  nameOf: ({ name }) => name,
  startsEmpty: () => true,
});
