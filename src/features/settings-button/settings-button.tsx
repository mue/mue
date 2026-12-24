import { cn } from 'cn';
import { SettingsIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { ButtonWidget, buttonIcon } from '@/features/widgets/components/button-widget';

export function SettingsButton() {
  const t = useT();
  const zoom = useSetting('settingsButton.zoom');
  const hover = useSetting('settingsButton.hover');

  return (
    <ButtonWidget
      label={t('app.tabs.settings')}
      keybind="settings"
      zoom={zoom}
      hover={hover}
      onClick={() => navigate('/settings')}
    >
      <SettingsIcon className={cn(buttonIcon, 'group-hover/button:rotate-60')} />
    </ButtonWidget>
  );
}
