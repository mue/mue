import { cn } from 'cn';
import { MaximizeIcon } from 'lucide-react';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { setMaximised, uiStore } from '@/lib/ui';

import { postEvent } from '@/features/stats/api/stats';
import { ButtonWidget, buttonIcon } from '@/features/widgets/components/button-widget';

export function Maximise() {
  const t = useT();
  const background = useSetting('background.enabled');
  const zoom = useSetting('maximise.zoom');
  const hover = useSetting('maximise.hover');
  const maximised = useStore(uiStore, (state) => state.maximised);

  const toggle = () => {
    postEvent('feature', maximised ? 'Background unmaximise' : 'Background maximise');
    setMaximised(!maximised);
  };

  if (!background) {
    return null;
  }

  return (
    <ButtonWidget
      label={t('maximise.settings.title')}
      keybind="maximise"
      aria-pressed={maximised}
      zoom={zoom}
      hover={hover && !maximised}
      onClick={toggle}
    >
      <MaximizeIcon className={cn(buttonIcon, 'group-hover/button:scale-115')} />
    </ButtonWidget>
  );
}
