import { Segmented } from '@mue/ui/segmented';
import { PlusIcon, XIcon } from 'lucide-react';
import { useState } from 'react';

import { ColourField } from '@/components/settings/controls/colour-picker';
import { Slider } from '@/components/settings/controls/slider';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';

import {
  formatFill,
  parseFill,
  spread,
  type Fill,
  type FillType,
} from '@/features/background/media/fill';

const TYPES = ['solid', 'linear', 'radial'] as const;
const MAX_COLOURS = 5;
const SECOND_COLOUR = '#ff5c25';

export function ColourSettings() {
  const t = useT();
  const fill = parseFill(useSetting('background.colour'));

  const [others, setOthers] = useState(() => fill.stops.slice(1));

  const { type, angle, stops } = fill;
  const colours = stops.map(({ colour }) => colour);
  const typeTitle = t('background.settings.colour.type.title');

  const change = (changes: Partial<Fill>) => {
    setSetting('background.colour', formatFill({ ...fill, ...changes }));
  };

  const changeType = (next: string) => {
    if (next === 'solid') {
      setOthers(stops.slice(1));
    }

    const restored = others.length ? [...stops, ...others] : spread([...colours, SECOND_COLOUR]);

    change({ type: next as FillType, stops: stops.length > 1 ? stops : restored });
  };

  const recolour = (index: number, colour: string) => {
    change({ stops: stops.map((stop, i) => (i === index ? { ...stop, colour } : stop)) });
  };

  return (
    <Group>
      <Row title={typeTitle} reset="background.colour">
        <Segmented
          label={typeTitle}
          value={type}
          onChange={changeType}
          options={TYPES.map((value) => ({
            value,
            label: t(`background.settings.colour.type.options.${value}`),
          }))}
        />
      </Row>

      {type === 'solid' ? (
        <Row title={t('background.settings.colour.colour')}>
          <ColourField
            label={t('background.settings.colour.colour')}
            value={colours[0]!}
            onChange={(colour) => recolour(0, colour)}
          />
        </Row>
      ) : (
        <Row stacked title={t('background.settings.colour.colours')}>
          <div className="flex flex-wrap items-center gap-2">
            {colours.map((colour, index) => (
              <div key={index} className="flex items-center">
                <ColourField
                  label={t('background.settings.colour.number', { number: index + 1 })}
                  value={colour}
                  onChange={(next) => recolour(index, next)}
                />

                {colours.length > 2 && (
                  <button
                    type="button"
                    aria-label={t('background.settings.colour.remove', { number: index + 1 })}
                    onClick={() => change({ stops: spread(colours.filter((_, i) => i !== index)) })}
                    className="grid size-8 cursor-pointer place-items-center rounded-[8px] border-0 bg-transparent p-0 text-[16px] text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <XIcon />
                  </button>
                )}
              </div>
            ))}

            {colours.length < MAX_COLOURS && (
              <Button
                icon={<PlusIcon />}
                label={t('background.settings.colour.add')}
                onClick={() => change({ stops: spread([...colours, colours.at(-1)!]) })}
              />
            )}
          </div>
        </Row>
      )}

      {type === 'linear' && (
        <Row title={t('background.settings.colour.angle')}>
          <Slider
            title={t('background.settings.colour.angle')}
            value={angle}
            onChange={(next) => change({ angle: next })}
            min={0}
            max={360}
            unit="°"
          />
        </Row>
      )}
    </Group>
  );
}
