import { cn } from 'cn';

import { OPENSTREETMAP_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { timing } from '@/features/background/components/photo-info/photo-look';
import { WORLD_OUTLINE } from '@/features/background/components/photo-info/world-outline';

const SPAN = 120;
const WRAPS = [-360, 0, 360];

type Props = { latitude: number; longitude: number; collapses: boolean };

export function PhotoThumbnail({ latitude, longitude, collapses }: Props) {
  const t = useT();
  const shown = useSetting('background.photoMap');
  const crosshair = useSetting('background.mapCrosshair');

  if (!shown) {
    return null;
  }

  const x = longitude;
  const y = -latitude;

  return (
    <div
      className={cn(
        'me-3 w-[46px] shrink-0 overflow-hidden',
        collapses &&
          'transition-[width,margin,opacity] photo-open:me-0 photo-open:w-0 photo-open:opacity-0',
        collapses && timing,
      )}
    >
      <a
        href={`${OPENSTREETMAP_URL}/?mlat=${latitude}&mlon=${longitude}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('common.alt_text.location')}
        className="box-border block size-[46px] overflow-hidden rounded-[8px] border border-solid border-glass-ring bg-modal-secondary"
      >
        <svg
          aria-hidden
          viewBox={`${x - SPAN / 2} ${y - SPAN / 2} ${SPAN} ${SPAN}`}
          className="block size-full"
        >
          {WRAPS.map((offset) => (
            <path
              key={offset}
              d={WORLD_OUTLINE}
              transform={`translate(${offset})`}
              className="fill-glass-foreground/20"
            />
          ))}

          {crosshair ? (
            <path
              d={`M${x - 16} ${y}h32M${x} ${y - 16}v32`}
              vectorEffect="non-scaling-stroke"
              className="stroke-white/92 stroke-[1.5px] drop-shadow-[0_0_2px_rgb(0_0_0/40%)] [stroke-linecap:round]"
            />
          ) : (
            <circle
              cx={x}
              cy={y}
              r="10"
              vectorEffect="non-scaling-stroke"
              className="fill-(--brand) stroke-white/95 stroke-[1.5px] drop-shadow-[0_0_1px_rgb(0_0_0/40%)]"
            />
          )}
        </svg>
      </a>
    </div>
  );
}
