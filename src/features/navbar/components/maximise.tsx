import { MaximizeIcon } from 'lucide-react';
import { useState } from 'react';

import { useT } from '@/lib/i18n';
import { getSetting } from '@/lib/settings';

import { NavbarButton } from '@/features/navbar/components/navbar-button';
import { postEvent } from '@/features/stats/api/stats';

const COLOUR_TYPES = ['colour', 'random_colour', 'random_gradient'];

function filterBackground(blur: number, brightness: number, withFilter: boolean) {
  if (COLOUR_TYPES.includes(getSetting('background.type'))) {
    return;
  }

  const element = document.getElementById('backgroundImage');

  if (!element) {
    return;
  }

  const filter = getSetting('background.filter');
  const extra =
    withFilter && filter !== 'none' ? `${filter}(${getSetting('background.filterAmount')}%)` : '';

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

    if (widgets) {
      widgets.style.display = hidden ? 'flex' : 'none';
    }

    if (hidden) {
      filterBackground(getSetting('background.blur'), getSetting('background.brightness'), true);
      postEvent('feature', 'Background unmaximise');
    } else {
      filterBackground(0, 100, false);
      postEvent('feature', 'Background maximise');
    }

    setHidden(!hidden);
  };

  return (
    <NavbarButton label={t('navbar.widget.maximise')} onClick={toggle}>
      <MaximizeIcon className="topicons" />
    </NavbarButton>
  );
}
