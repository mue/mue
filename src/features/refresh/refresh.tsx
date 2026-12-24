import { cn } from 'cn';
import { useState } from 'react';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewBackground, requestNewQuote } from '@/lib/ui';

import { REFRESH_LABELS } from '@/features/refresh/labels';
import { RefreshIcon } from '@/features/refresh/refresh-icon';
import type { RefreshTarget } from '@/features/refresh/settings';
import { ButtonWidget, buttonIcon } from '@/features/widgets/components/button-widget';

function refresh(target: RefreshTarget) {
  if (target === 'page') {
    window.location.reload();
    return;
  }

  if (target !== 'background') {
    requestNewQuote();
  }

  if (target !== 'quote') {
    requestNewBackground();
  }
}

export function Refresh() {
  const t = useT();
  const target = useSetting('refresh.target');
  const zoom = useSetting('refresh.zoom');
  const hover = useSetting('refresh.hover');
  const [turns, setTurns] = useState(0);

  const run = () => {
    setTurns(turns + 1);
    refresh(target);
  };

  return (
    <ButtonWidget label={t(REFRESH_LABELS[target])} zoom={zoom} hover={hover} onClick={run}>
      <RefreshIcon
        target={target}
        className={cn('refreshicon', buttonIcon)}
        style={{ rotate: `${turns * 360}deg` }}
      />
    </ButtonWidget>
  );
}
