import { useStore } from 'zustand';

import { useSetting } from '@/lib/settings';

import { BackgroundLayer } from '@/features/background/components/layers/background-layer';
import { FilterOverlay } from '@/features/background/components/layers/filter-overlay';
import { Notices } from '@/features/background/components/layers/notices';
import PhotoInformation from '@/features/background/components/photo-info/photo-information';
import { useBackgroundLoader } from '@/features/background/hooks/use-background-loader';
import { useLayers } from '@/features/background/hooks/use-layers';
import { shownBackground } from '@/features/background/state';

export default function Background() {
  const type = useSetting('background.type');
  const data = useStore(shownBackground, (state) => state.data);

  const arriving = useStore(shownBackground, (state) => state.arriving);
  const info = arriving ?? data?.photoInfo;

  const { layers, settle, show } = useLayers();

  useBackgroundLoader(show);

  return (
    <>
      <div className="fixed inset-0 -z-2 overflow-hidden">
        {layers.map((layer, index) => (
          <BackgroundLayer
            key={layer.key}
            layer={layer}
            top={index === layers.length - 1}
            onSettled={settle}
          />
        ))}
      </div>

      <Notices customEmpty={type === 'custom' && data === null} />
      {info?.credit && <PhotoInformation info={info} />}

      <FilterOverlay />
    </>
  );
}
