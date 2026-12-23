import { RefreshCwIcon } from 'lucide-react';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewBackground, requestNewQuote } from '@/lib/ui';

import { REFRESH_LABELS } from '@/features/refresh/labels';
import type { RefreshTarget } from '@/features/refresh/settings';
import { ButtonWidget } from '@/features/widgets/components/button-widget';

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

  return (
    <ButtonWidget
      label={t(REFRESH_LABELS[target])}
      zoom={zoom}
      hover={hover}
      onClick={() => refresh(target)}
    >
      <RefreshCwIcon className="refreshicon topicons" />
    </ButtonWidget>
  );
}
