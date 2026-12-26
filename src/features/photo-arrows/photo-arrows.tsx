import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';

import { useT } from '@/lib/i18n';
import { useSetting, useZoom } from '@/lib/settings';

import { showNext, showPrevious } from '@/features/background/api/shown/photo-steps';
import { useHasPrevious } from '@/features/background/hooks/use-has-previous';
import { GlassButton } from '@/features/widgets/components/popup/button-widget';
import { Reveal } from '@/features/widgets/components/popup/reveal';

export function PhotoArrows({ preview = false }: { preview?: boolean }) {
  const t = useT();

  const enabled = useSetting('background.enabled');
  const type = useSetting('background.type');
  const hover = useSetting('photoArrows.hover');
  const zoom = useZoom('photoArrows.zoom');

  const previous = useHasPrevious() || preview;

  if (!preview && (!enabled || type === 'colour')) {
    return null;
  }

  return (
    <Reveal hover={hover}>
      <div className="flex gap-2">
        <GlassButton
          label={t('background.widget.menu.previous')}
          keybind="previousBackground"
          zoom={zoom}
          aria-disabled={!previous}
          onClick={() => void showPrevious()}
        >
          <ChevronLeftIcon className="topicons transition-opacity duration-150 in-aria-disabled:opacity-40 rtl:-scale-x-100" />
        </GlassButton>

        <GlassButton
          label={t('background.widget.menu.next')}
          keybind="newBackground"
          zoom={zoom}
          onClick={() => void showNext()}
        >
          <ChevronRightIcon className="topicons rtl:-scale-x-100" />
        </GlassButton>
      </div>
    </Reveal>
  );
}
