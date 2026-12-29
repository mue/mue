import { SettingsIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { preloadSettings } from '@/features/main-modal/lazy-main-modal';
import { ButtonWidget } from '@/features/widgets/components/popup/button-widget';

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
      onPointerEnter={preloadSettings}
      onFocus={preloadSettings}
    >
      <SettingsIcon className="topicons" />
    </ButtonWidget>
  );
}
