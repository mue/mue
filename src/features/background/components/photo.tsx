import { cn } from 'cn';
import { useStore } from 'zustand';

import { TextureLayer } from '@/features/background/components/texture-layer';
import { useFilters, videoFilter, type FilterSettings } from '@/features/background/media/filters';
import { paintOf } from '@/features/background/media/paint';
import { shownBackground } from '@/features/background/state';

const STAGE_WIDTH = 860;

const layer = 'absolute inset-0 size-full';

function FilteredPhoto({ filters }: { filters: FilterSettings }) {
  const { url, video, style } = useStore(shownBackground, (state) => state.data) ?? {};

  const blur = filters.blur * Math.min(1, STAGE_WIDTH / window.innerWidth);

  const effects = {
    inset: blur * -2,
    filter: videoFilter({ ...filters, blur }),
  };

  return (
    <span aria-hidden className={cn(layer, 'block overflow-hidden bg-[#2e2e2e]')}>
      <span
        className="absolute block transition-[filter] duration-400 ease-in-out in-data-sliding:transition-none motion-reduce:transition-none"
        style={{ ...effects, background: paintOf(style) }}
      >
        {url &&
          (video ? (
            <video muted preload="metadata" src={url} className={cn(layer, 'object-cover')} />
          ) : (
            <img src={url} alt="" draggable={false} className={cn(layer, 'object-cover')} />
          ))}
      </span>
    </span>
  );
}

function SavedPhoto() {
  return (
    <>
      <FilteredPhoto filters={useFilters()} />
      <TextureLayer />
    </>
  );
}

export function Photo({ filters }: { filters?: FilterSettings }) {
  return filters ? <FilteredPhoto filters={filters} /> : <SavedPhoto />;
}
