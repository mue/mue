import { IconButton } from '@mue/ui/button';
import { Segmented } from '@mue/ui/segmented';
import { ArrowLeftRightIcon, Trash2Icon } from 'lucide-react';
import { useRef, useState } from 'react';

import { ColourPanel } from '@/components/settings/controls/colour/colour-panel';
import { NumberField } from '@/components/settings/controls/number-field';
import { Group } from '@/components/settings/group';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';

import {
  formatFill,
  parseFill,
  spread,
  type Fill,
  type FillType,
  type Stop,
} from '@/features/background/media/look/fill';
import { AngleDial } from '@/features/background/options/colour/angle-dial';
import {
  GradientBar,
  inOrder,
  MIN_STOPS,
  type KeyedStop,
} from '@/features/background/options/colour/gradient-bar';

const TYPES = ['solid', 'linear', 'radial'] as const;
const SECOND_COLOUR = '#ff5c25';

const withIds = (stops: Stop[], first = 0): KeyedStop[] => {
  return stops.map((stop, index) => ({ ...stop, id: first + index }));
};

const plain = (stops: KeyedStop[]) => inOrder(stops).map(({ colour, at }) => ({ colour, at }));

export function ColourSettings() {
  const t = useT();
  const stored = useSetting('background.colour');
  const { type, angle, stops: saved } = parseFill(stored);

  const [edited, setEdited] = useState(() => withIds(saved));
  const [selectedId, setSelectedId] = useState(0);
  const [others, setOthers] = useState(() => saved.slice(1));
  const nextId = useRef(saved.length);

  const fresh = formatFill({ type, angle, stops: plain(edited) }) === stored;
  const stops = fresh ? edited : withIds(saved);
  const selected = stops.find(({ id }) => id === selectedId) ?? stops[0]!;

  const typeTitle = t('background.settings.colour.type.title');
  const angleTitle = t('background.settings.colour.angle');
  const coloursTitle = t('background.settings.colour.colours');
  const colourTitle = t('background.settings.colour.colour');

  const save = (next: KeyedStop[], changes: Partial<Fill> = {}) => {
    setEdited(next);
    setSetting('background.colour', formatFill({ type, angle, ...changes, stops: plain(next) }));
  };

  const update = (id: number, changes: Partial<Stop>) => {
    save(stops.map((stop) => (stop.id === id ? { ...stop, ...changes } : stop)));
  };

  const changeType = (next: string) => {
    const colours = plain(stops);

    if (next === 'solid') {
      setOthers(colours.slice(1));
    }

    const restored = others.length
      ? [colours[0]!, ...others]
      : spread([colours[0]!.colour, SECOND_COLOUR]);

    save(withIds(colours.length > 1 ? colours : restored), { type: next as FillType });
    setSelectedId(0);
  };

  const add = (stop: Stop) => {
    const id = Math.max(nextId.current, ...stops.map((other) => other.id + 1));

    nextId.current = id + 1;
    save([...stops, { ...stop, id }]);
    setSelectedId(id);
  };

  const remove = (id: number) => {
    const left = inOrder(stops.filter((stop) => stop.id !== id));
    const removed = stops.find((stop) => stop.id === id)!;

    save(left);
    setSelectedId((left.findLast(({ at }) => at <= removed.at) ?? left[0]!).id);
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
        <Row stacked title={colourTitle}>
          <ColourPanel
            label={colourTitle}
            value={stops[0]!.colour}
            onChange={(colour) => update(stops[0]!.id, { colour })}
          />
        </Row>
      ) : (
        <Row stacked title={coloursTitle} description={t('background.settings.colour.add')}>
          <GradientBar
            label={coloursTitle}
            stops={stops}
            selected={selected.id}
            onSelect={setSelectedId}
            onAdd={add}
            onMove={(id, at) => update(id, { at })}
            onRemove={remove}
          />

          <ColourPanel
            key={selected.id}
            label={t('background.settings.colour.number', {
              number: inOrder(stops).indexOf(selected) + 1,
              total: stops.length,
            })}
            value={selected.colour}
            onChange={(colour) => update(selected.id, { colour })}
          />

          <div className="flex flex-wrap items-center gap-2 pb-1">
            <span className="me-1 text-[13px] text-muted-foreground">
              {t('background.settings.colour.position')}
            </span>

            <NumberField
              value={selected.at}
              label={t('background.settings.colour.position')}
              min={0}
              max={100}
              unit="%"
              onChange={(at) => update(selected.id, { at })}
            />

            <IconButton
              label={t('background.settings.colour.remove')}
              disabled={stops.length <= MIN_STOPS}
              onClick={() => remove(selected.id)}
            >
              <Trash2Icon />
            </IconButton>

            <IconButton
              label={t('background.settings.colour.reverse')}
              onClick={() => save(stops.map((stop) => ({ ...stop, at: 100 - stop.at })))}
            >
              <ArrowLeftRightIcon />
            </IconButton>
          </div>
        </Row>
      )}

      {type === 'linear' && (
        <Row title={angleTitle}>
          <AngleDial
            label={angleTitle}
            value={angle}
            onChange={(next) => save(stops, { angle: next })}
          />
        </Row>
      )}
    </Group>
  );
}
