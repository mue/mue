import { RefreshCwIcon } from 'lucide-react';
import { useStore } from 'zustand';

import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';

import { PhotoStage } from '@/features/background/components/photo-stage';
import { backgroundState } from '@/features/background/state';

export function BackgroundPreview() {
  const t = useT();
  const type = useSetting('background.type');
  const favourite = useStore(backgroundState, (state) => state.favourite);

  const label = t('background.settings.show_another');
  const changeable = type !== 'colour' && !favourite;

  return (
    <PhotoStage>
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
