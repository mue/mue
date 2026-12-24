import { Tooltip } from '@mue/ui/tooltip';
import { cn } from 'cn';

import { PhotoStage } from '@/features/background/components/photo-stage';
import { useShownWidgets } from '@/features/widgets/api/items';
import { WIDGETS } from '@/features/widgets/definitions';
import { screenSize, useWidgetRects } from '@/features/widgets/editor/measure';
import type { WidgetItem } from '@/features/widgets/settings';
import { useWidgetNames } from '@/features/widgets/widget-types';

const percent = (length: number, total: number) => `${(length / total) * 100}%`;

const CARDS: string[] = ['group', 'search', 'quoteInfo', 'weather', 'embed'];

const isCard = ({ type }: WidgetItem) => Boolean(WIDGETS[type].kind) || CARDS.includes(type);

const hasNoCard = ({ type, settings }: WidgetItem) => {
  return type === 'group' && settings?.background === 'none';
};

export function PagePreview({ onOpen }: { onOpen: (id: string) => void }) {
  const nameOf = useWidgetNames();
  const shown = useShownWidgets();
  const rects = useWidgetRects(shown.map(({ id }) => id));

  const screen = screenSize();

  const groupsFirst = [
    ...shown.filter(({ type }) => type === 'group'),
    ...shown.filter(({ type }) => type !== 'group'),
  ];

  return (
    <PhotoStage className="h-auto">
      <div className="relative" style={{ aspectRatio: `${screen.width} / ${screen.height}` }}>
        {groupsFirst.map((item) => {
          const rect = rects[item.id];

          if (!rect?.width || !rect.height || hasNoCard(item)) {
            return null;
          }

          return (
            <Tooltip key={item.id} label={nameOf(item.id)}>
              <button
                type="button"
                aria-hidden
                tabIndex={-1}
                onClick={() => onOpen(item.id)}
                className={cn(
                  'absolute cursor-pointer rounded-[4px] border-0 p-0 transition-[background-color,box-shadow] duration-150 hover:ring-2 hover:ring-brand',
                  isCard(item) ? 'bg-card/80 ring-1 ring-white/50' : 'bg-white/80',
                )}
                style={{
                  left: percent(rect.x, screen.width),
                  top: percent(rect.y, screen.height),
                  width: percent(rect.width, screen.width),
                  height: percent(rect.height, screen.height),
                }}
              />
            </Tooltip>
          );
        })}
      </div>
    </PhotoStage>
  );
}
