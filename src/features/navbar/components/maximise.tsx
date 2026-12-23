import { useState } from 'react';
import { MdCropFree } from 'react-icons/md';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { getSetting } from '@/lib/settings';
import { NavbarButton } from '@/features/navbar/components/navbar-button';

const COLOUR_TYPES = ['colour', 'random_colour', 'random_gradient'];

function filterBackground(blur: number, brightness: number, withFilter: boolean) {
  if (COLOUR_TYPES.includes(getSetting('backgroundType'))) return;
  const element = document.getElementById('backgroundImage');
  if (!element) return;
  const filter = getSetting('backgroundFilter');
  const extra =
    withFilter && filter !== 'none' ? `${filter}(${getSetting('backgroundFilterAmount')}%)` : '';
  const url = element.style.backgroundImage.replace('url("', '').replace('")', '');
  element.setAttribute(
    'style',
    `background-image: url(${url}); -webkit-filter: blur(${blur}px) brightness(${brightness}%) ${extra};`,
  );
}

export function Maximise() {
  const t = useT();
  const [hidden, setHidden] = useState(false);

  const toggle = () => {
    const widgets = document.getElementById('widgets');
    if (widgets) widgets.style.display = hidden ? 'flex' : 'none';
    if (hidden) {
      filterBackground(getSetting('blur'), getSetting('brightness'), true);
      variables.stats.postEvent('feature', 'Background unmaximise');
    } else {
      filterBackground(0, 100, false);
      variables.stats.postEvent('feature', 'Background maximise');
    }
    setHidden(!hidden);
  };

  return (
    <NavbarButton
      label={t('modals.main.settings.sections.background.buttons.view')}
      onClick={toggle}
    >
      <MdCropFree className="topicons" />
    </NavbarButton>
  );
}
