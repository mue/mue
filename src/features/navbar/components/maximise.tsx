import { MaximizeIcon } from 'lucide-react';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { setMaximised, uiStore } from '@/lib/ui';

import { NavbarButton } from '@/features/navbar/components/navbar-button';
import { postEvent } from '@/features/stats/api/stats';

export function Maximise() {
  const t = useT();
  const hidden = useStore(uiStore, (state) => state.maximised);

  const toggle = () => {
    const widgets = document.getElementById('widgets');

    if (widgets) {
      widgets.style.display = hidden ? 'flex' : 'none';
    }

    if (hidden) {
      postEvent('feature', 'Background unmaximise');
    } else {
      postEvent('feature', 'Background maximise');
    }

    setMaximised(!hidden);
  };

  return (
    <NavbarButton label={t('navbar.widget.maximise')} onClick={toggle}>
      <MaximizeIcon className="topicons" />
    </NavbarButton>
  );
}
