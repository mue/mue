import { ImageUpIcon } from 'lucide-react';

import { Tiles } from '@/components/settings/controls/tiles';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewBackground } from '@/lib/ui';

import { backgroundState } from '@/features/background/state';
import { PackIcons } from '@/features/marketplace/components/packs/pack-icons';

const icon = 'text-[24px] text-muted-foreground';

const swatches = ['bg-[#e4572e]', 'bg-[#2e86ab]', 'bg-[#f3a712]', 'bg-[#669b7c]'];

function showSource() {
  if (backgroundState.getState().favourite) {
    backgroundState.setState({ favourite: null });
    requestNewBackground();
  }
}

export function SourceTiles() {
  const t = useT();
  const colour = useSetting('background.colour');

  return (
    <Tiles
      name="background.type"
      label={t('background.settings.source.title')}
      onChange={showSource}
      options={[
        {
          value: 'photo_pack',
          label: t('background.settings.type.options.photo_pack'),
          preview: <PackIcons type="photos" />,
        },
        {
          value: 'custom',
          label: t('background.settings.type.options.custom_image'),
          preview: <ImageUpIcon className={icon} />,
        },
        {
          value: 'colour',
          label: t('background.settings.type.options.custom_colour'),
          preview: <span className="size-full" style={{ background: colour }} />,
        },
        {
          value: 'random_colour',
          label: t('background.settings.type.options.random_colour'),
          preview: (
            <span className="grid size-full grid-cols-2">
              {swatches.map((swatch) => (
                <span key={swatch} className={swatch} />
              ))}
            </span>
          ),
        },
        {
          value: 'random_gradient',
          label: t('background.settings.type.options.random_gradient'),
          preview: (
            <span className="size-full bg-[linear-gradient(to_bottom_right,#e4572e,#f3a712,#2e86ab)]" />
          ),
        },
      ]}
    />
  );
}
