import { cn } from 'cn';
import { ImageIcon, MenuIcon } from 'lucide-react';
import { createElement, type CSSProperties, type ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { PhotoStage } from '@/features/background/components/photo-stage';
import { placementStyle } from '@/features/widgets/api/geometry';
import { COLUMNS, inColumn, useShownWidgets } from '@/features/widgets/api/items';
import type { Column, Position, WidgetItem } from '@/features/widgets/settings';
import { WIDGET_TYPES, useWidgetNames } from '@/features/widgets/widget-types';

const WIDTH = 860;
const HEIGHT = 320;

const SIDES: Record<Column, string> = {
  left: 'left-2 items-start',
  center: 'inset-x-0 items-center',
  right: 'right-2 items-end',
};

const chip =
  'pointer-events-auto flex max-w-40 cursor-pointer items-center gap-1.5 rounded-[7px] border-0 bg-glass px-2 py-1 text-[12px] font-medium text-glass-foreground ring-1 ring-glass-ring backdrop-blur-glass transition-shadow duration-150 hover:ring-2 hover:ring-brand focus-visible:ring-2 focus-visible:ring-brand [&_svg]:shrink-0';

function Placed({ position, children }: { position: Position; children: ReactNode }) {
  const scaled = {
    ...position,
    x: (position.x * WIDTH) / window.innerWidth,
    y: (position.y * HEIGHT) / window.innerHeight,
  };

  return (
    <div
      className="absolute w-max translate-x-(--shift-x) translate-y-(--shift-y)"
      style={placementStyle(scaled) as CSSProperties}
    >
      {children}
    </div>
  );
}

type Props = { highlighted: string | null; onOpen: (id: string) => void };

export function WidgetMap({ highlighted, onOpen }: Props) {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();
  const controls = useSetting('widgets.controls');
  const photoInformation = useSetting('background.photoInformation');

  const renderChip = (item: WidgetItem) => {
    const button = (
      <button
        type="button"
        onClick={() => onOpen(item.id)}
        className={cn(chip, highlighted === item.id && 'ring-2 ring-brand')}
      >
        {createElement(WIDGET_TYPES[item.type].icon)}
        <span className="truncate">{nameOf(item.id)}</span>
      </button>
    );

    if (item.type !== 'group') {
      return <div key={item.id}>{button}</div>;
    }

    return (
      <div
        key={item.id}
        className="flex flex-col items-center gap-1 rounded-[10px] bg-glass/40 p-1 ring-1 ring-glass-ring"
      >
        {button}
        {inColumn(shown, item.id).map(renderChip)}
      </div>
    );
  };

  return (
    <PhotoStage className="h-[320px]">
      <div dir="ltr" className="absolute inset-0">
        {COLUMNS.map((side) => (
          <div
            key={side}
            className={cn(
              'pointer-events-none absolute inset-y-0 flex flex-col justify-center gap-1',
              SIDES[side],
            )}
          >
            {inColumn(shown, side).map(renderChip)}
          </div>
        ))}

        {shown.map(
          (item) =>
            item.position && (
              <Placed key={item.id} position={item.position}>
                {renderChip(item)}
              </Placed>
            ),
        )}

        <Placed position={controls.navbar}>
          <button type="button" onClick={() => onOpen('navbar')} className={chip}>
            <MenuIcon />
            {t('navbar.settings.title')}
          </button>
        </Placed>

        {photoInformation && (
          <Placed position={controls.photo}>
            <button type="button" onClick={() => navigate('/settings/background')} className={chip}>
              <ImageIcon />
              {t('widgets.editor.photo')}
            </button>
          </Placed>
        )}
      </div>
    </PhotoStage>
  );
}
