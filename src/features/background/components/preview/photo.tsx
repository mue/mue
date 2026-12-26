import { cn } from 'cn';
import { useStore } from 'zustand';

import { useSetting } from '@/lib/settings';

import { TextureLayer } from '@/features/background/components/layers/texture-layer';
import {
  useFilters,
  videoFilter,
  type FilterSettings,
} from '@/features/background/media/look/filters';
import { paintOf } from '@/features/background/media/look/paint';
import { backdropOf } from '@/features/background/media/look/placeholder';
import { shownBackground } from '@/features/background/state';

const STAGE_WIDTH = 860;

const layer = 'absolute inset-0 size-full';

type Props = { filters: FilterSettings; whole?: boolean };

function FilteredPhoto({ filters, whole = false }: Props) {
  const { url, video, style, photoInfo } = useStore(shownBackground, (state) => state.data) ?? {};

  const blur = filters.blur * Math.min(1, STAGE_WIDTH / window.innerWidth);

  const effects = {
    inset: blur * -2,
    filter: videoFilter({ ...filters, blur }),
  };

  const picture = cn(layer, whole ? 'object-contain' : 'object-cover');

  return (
    <span aria-hidden className={cn(layer, 'block overflow-hidden bg-[#2e2e2e]')}>
      <span
        className="absolute block transition-[filter] duration-400 ease-in-out in-data-sliding:transition-none motion-reduce:transition-none"
        style={{
          ...effects,
          ...(whole && url ? backdropOf(photoInfo) : { background: paintOf(style) }),
        }}
      >
        {url &&
          (video ? (
            <video muted preload="metadata" src={url} className={picture} />
          ) : (
            <img src={url} alt="" draggable={false} className={picture} />
          ))}
      </span>
    </span>
  );
}

function SavedPhoto({ whole }: { whole: boolean }) {
  return (
    <>
      <FilteredPhoto filters={useFilters()} whole={whole} />
      <TextureLayer />
    </>
  );
}

export function Photo({ filters }: { filters?: FilterSettings }) {
  return filters ? <FilteredPhoto filters={filters} /> : <SavedPhoto whole={false} />;
}

export function PhotoOnScreen() {
  return <SavedPhoto whole={useSetting('background.fit') === 'fit'} />;
}
