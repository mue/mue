import { SettingsIcon } from 'lucide-react';

import { settingsButtonSettings } from '@/features/settings-button/settings';
import { defineWidget } from '@/features/widgets/define';

export const settingsButtonWidget = defineWidget({
  icon: SettingsIcon,
  title: 'app.tabs.settings',
  about: 'widgets.settings.about_settings_button',
  category: 'custom',
  kind: 'button',
  place: { anchor: 'top-right', x: 16, y: 16 },
  defaults: settingsButtonSettings,
  sharing: { zoom: 'look', hover: 'look' },
});
