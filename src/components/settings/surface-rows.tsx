import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Segmented } from '@/components/settings/controls/segmented';
import { Slider } from '@/components/settings/controls/slider';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';
import { same } from '@/utils/same';

import { pageSurface } from '@/features/settings/surface';
import { SURFACE_RANGES } from '@/features/widgets/appearance';
import type { StyledType } from '@/features/widgets/definitions';

type Base = 'app.surface' | `${StyledType}.surface`;
type Amount = keyof typeof SURFACE_RANGES;

function AmountRow({ base, part }: { base: Base; part: Amount }) {
  const t = useT();
  const title = t(`common.appearance.surface.${part}`);
  const [min, max] = SURFACE_RANGES[part];

  return (
    <Row title={title} reset={`${base}.${part}`}>
      <Slider
        name={`${base}.${part}`}
        title={title}
        min={min}
        max={max}
        unit={part === 'opacity' ? '%' : 'px'}
      />
    </Row>
  );
}

function ColourRow({ base, part }: { base: Base; part: 'colour' | 'borderColour' }) {
  const t = useT();
  const title = t(`common.appearance.surface.${part}`);

  return (
    <Row title={title} reset={`${base}.${part}`}>
      <ColourPicker name={`${base}.${part}`} label={title} />
    </Row>
  );
}

export function SurfaceRows({ base, padded = false }: { base: Base; padded?: boolean }) {
  const t = useT();
  const background = useSetting(`${base}.background`);
  const border = useSetting(`${base}.border`);

  const title = t('common.appearance.surface.background.title');
  const shadow = t('common.appearance.surface.shadow.title');

  return (
    <>
      <Row title={title}>
        <Segmented
          name={`${base}.background`}
          label={title}
          options={(['glass', 'solid', 'none'] as const).map((value) => ({
            value,
            label: t(`common.appearance.surface.background.options.${value}`),
          }))}
        />
      </Row>

      {background !== 'none' && (
        <>
          <ColourRow base={base} part="colour" />

          {background === 'glass' && (
            <>
              <AmountRow base={base} part="opacity" />
              <AmountRow base={base} part="blur" />
            </>
          )}

          <AmountRow base={base} part="radius" />
          {padded && <AmountRow base={base} part="padding" />}
          <AmountRow base={base} part="border" />
          {border > 0 && <ColourRow base={base} part="borderColour" />}

          <Row title={shadow}>
            <Segmented
              name={`${base}.shadow`}
              label={shadow}
              options={(['none', 'soft', 'strong'] as const).map((value) => ({
                value,
                label: t(`common.appearance.surface.shadow.options.${value}`),
              }))}
            />
          </Row>
        </>
      )}
    </>
  );
}

export function WidgetSurface({ widget }: { widget: StyledType }) {
  const t = useT();
  const surface = useSetting(`${widget}.surface`);
  const { custom } = surface;
  const page = useSetting('app.surface');
  const { setSetting } = useSettingActions();

  const start = (on: boolean) => {
    const { custom: _custom, ...own } = surface;

    if (on && same(own, pageSurface)) {
      setSetting(`${widget}.surface`, { ...page, custom: true });
    }
  };

  return (
    <>
      <SwitchRow
        name={`${widget}.surface.custom`}
        onChange={start}
        title={t('common.appearance.surface.custom.title')}
        description={t('common.appearance.surface.custom.description')}
      />

      {custom && <SurfaceRows base={`${widget}.surface`} padded />}
    </>
  );
}
