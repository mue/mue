import { Slider } from '@/components/settings/controls/slider';
import { Tiles } from '@/components/settings/controls/tiles';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { isPattern, TEXTURES, textureStyle } from '@/features/background/media/look/texture';

const PREVIEW_AMOUNT = 60;

export function TextureSettings() {
  const t = useT();
  const texture = useSetting('background.texture');

  const title = t('background.settings.texture.title');
  const amount = t('background.settings.texture.amount');
  const size = t('background.settings.texture.size');

  return (
    <Group>
      <Row stacked title={title}>
        <Tiles
          name="background.texture"
          label={title}
          options={TEXTURES.map((value) => ({
            value,
            label: t(`background.settings.texture.options.${value}`),
            preview: (
              <span className="relative size-full bg-[#5b7f95]">
                <span
                  className="absolute inset-0"
                  style={textureStyle(value, PREVIEW_AMOUNT) ?? undefined}
                />
              </span>
            ),
          }))}
        />
      </Row>

      {texture !== 'none' && (
        <Row title={amount} reset="background.textureAmount">
          <Slider title={amount} name="background.textureAmount" min={5} max={100} unit="%" />
        </Row>
      )}

      {isPattern(texture) && (
        <Row title={size} reset="background.textureSize">
          <Slider
            title={size}
            name="background.textureSize"
            min={50}
            max={300}
            step={10}
            unit="%"
          />
        </Row>
      )}
    </Group>
  );
}
