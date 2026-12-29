import { useStore } from 'zustand';

import { uiStore } from '@/lib/ui';

import { TextureLayer } from '@/features/background/components/layers/texture-layer';
import { hasOverlay, overlayStyle, useFilters } from '@/features/background/media/look/filters';

const UNFILTERED = { blur: 0, brightness: 100, filter: 'none', amount: 0 };

export function FilterOverlay() {
  const maximised = useStore(uiStore, (state) => state.maximised);
  const filters = useFilters();

  const applied = maximised ? UNFILTERED : filters;

  return (
    <>
      {hasOverlay(filters) && (
        <div
          id="backgroundFilterOverlay"
          className="pointer-events-none fixed top-0 left-0 z-0 h-screen w-full transition-[backdrop-filter,background-color] duration-400 ease-in-out in-data-sliding:transition-none motion-reduce:transition-none"
          style={overlayStyle(applied)}
        />
      )}

      <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
        <TextureLayer />
      </div>
    </>
  );
}
