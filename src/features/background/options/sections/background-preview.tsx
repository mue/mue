import { ImagePlusIcon, RefreshCwIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';

import { PhotoStage } from '@/features/background/components/preview/photo-stage';
import { backgroundState, shownBackground } from '@/features/background/state';

export function BackgroundPreview() {
  const t = useT();
  const type = useSetting('background.type');
  const favourite = useStore(backgroundState, (state) => state.favourite);

  const data = useStore(shownBackground, (state) => state.data);

  const label = t('background.settings.show_another');
  const empty = type === 'custom' && data === null;
  const changeable = type !== 'colour' && !favourite && !empty;

  return (
    <PhotoStage>
      {empty && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white">
          <span className="text-[15px] font-semibold">
            {t('background.widget.no_images.title')}
          </span>

          <Button
            icon={<ImagePlusIcon />}
            label={t('background.widget.no_images.button')}
            onClick={() => navigate('/settings/background/source')}
          />
        </div>
      )}

      {changeable && (
        <Hint label={label}>
          <button
            type="button"
            aria-label={label}
            onClick={requestNewBackground}
            className="glass-button absolute end-3 bottom-3"
          >
            <RefreshCwIcon />
          </button>
        </Hint>
      )}
    </PhotoStage>
  );
}
