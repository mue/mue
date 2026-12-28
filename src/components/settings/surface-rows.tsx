import { Segmented as SegmentedButtons } from '@mue/ui/segmented';
import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';
import { useState } from 'react';

import { ColourPicker } from '@/components/settings/controls/colour-picker';
import { Segmented } from '@/components/settings/controls/segmented';
import { Slider } from '@/components/settings/controls/slider';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';
import { same } from '@/utils/values/same';

import { pageSurface } from '@/features/settings/surface';
import { SURFACE_RANGES } from '@/features/widgets/appearance';
import type { StyledSection } from '@/features/widgets/registry/registry';

type Base = 'app.surface' | `${StyledSection}.surface`;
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

const BACKGROUNDS = ['glass', 'solid', 'none'] as const;

export function SurfaceRows({ base }: { base: Base }) {
  const t = useT();
  const title = t('common.appearance.surface.background.title');

  return (
    <>
      <Row title={title}>
        <Segmented
          name={`${base}.background`}
          label={title}
          options={BACKGROUNDS.map((value) => ({
            value,
            label: t(`common.appearance.surface.background.options.${value}`),
          }))}
        />
      </Row>

      <SurfaceDetails base={base} />
    </>
  );
}

function SurfaceDetails({ base, padded = false }: { base: Base; padded?: boolean }) {
  const t = useT();
  const background = useSetting(`${base}.background`);
  const border = useSetting(`${base}.border`);
  const [more, setMore] = useState(false);

  const shadow = t('common.appearance.surface.shadow.title');

  return (
    <>
      {background !== 'none' && (
        <>
          <ColourRow base={base} part="colour" />

          {background === 'glass' && <AmountRow base={base} part="opacity" />}

          {more && (
            <>
              {background === 'glass' && <AmountRow base={base} part="blur" />}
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

          <button
            type="button"
            aria-expanded={more}
            onClick={() => setMore(!more)}
            className="flex min-h-11 w-full cursor-pointer items-center gap-1.5 border-0 bg-transparent px-4 text-[13px] font-medium text-muted-foreground transition-colors duration-150 [font-family:inherit] last:rounded-b-[12px] hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset in-data-compact:px-3"
          >
            {t(more ? 'common.appearance.surface.less' : 'common.appearance.surface.more')}
            <ChevronDownIcon className={cn('text-[16px]', more && 'rotate-180')} />
          </button>
        </>
      )}
    </>
  );
}

export function WidgetBackgroundRow({ widget }: { widget: StyledSection }) {
  const t = useT();
  const surface = useSetting(`${widget}.surface`);
  const page = useSetting('app.surface');
  const { setSetting } = useSettingActions();

  const title = t('background.settings.title');
  const { custom, ...own } = surface;

  const choose = (next: 'default' | (typeof BACKGROUNDS)[number]) => {
    if (next === 'default') {
      setSetting(`${widget}.surface`, { ...surface, custom: false });
      return;
    }

    const start = same({ ...own, background: pageSurface.background }, pageSurface) ? page : own;

    setSetting(`${widget}.surface`, { ...start, background: next, custom: true });
  };

  return (
    <Row title={title}>
      <SegmentedButtons
        label={title}
        value={custom ? own.background : 'default'}
        onChange={choose}
        className="in-data-compact:[&_label]:px-2"
        options={[
          { value: 'default', label: t('common.actions.default') },
          ...BACKGROUNDS.map((value) => ({
            value,
            label: t(`common.appearance.surface.background.options.${value}`),
          })),
        ]}
      />
    </Row>
  );
}

export function WidgetSurface({ widget }: { widget: StyledSection }) {
  const custom = useSetting(`${widget}.surface.custom`);

  return (
    <>
      <WidgetBackgroundRow widget={widget} />

      {custom && <SurfaceDetails base={`${widget}.surface`} padded={widget !== 'photoInfo'} />}
    </>
  );
}
