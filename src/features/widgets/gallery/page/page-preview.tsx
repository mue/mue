import { Tooltip } from '@mue/ui/tooltip';
import { useLayoutEffect, useRef, useState } from 'react';

import { PhotoStage } from '@/features/background/components/preview/photo-stage';
import { useShownWidgets } from '@/features/widgets/api/items/use-items';
import { screenSize, useWidgetRects } from '@/features/widgets/editor/measure';
import { copyOfPage } from '@/features/widgets/gallery/page/page-copy';
import { useWidgetNames } from '@/features/widgets/registry/widget-types';
import type { WidgetItem } from '@/features/widgets/settings';

const MEASURE_GAP = 100;
const TALLEST = '45dvh';

const percent = (length: number, total: number) => `${(length / total) * 100}%`;

const hasNoCard = ({ type, settings }: WidgetItem) => {
  return type === 'group' && settings?.background === 'none';
};

function Miniature({ changed }: { changed: unknown }) {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  const screen = screenSize();

  useLayoutEffect(() => {
    const outer = frame.current?.parentElement;

    if (!outer) {
      return;
    }

    const fit = () => setScale(outer.clientWidth / screen.width);
    const observer = new ResizeObserver(fit);

    fit();
    observer.observe(outer);
    return () => observer.disconnect();
  }, [screen.width]);

  useLayoutEffect(() => {
    const copy = copyOfPage();

    if (copy) {
      frame.current?.replaceChildren(copy);
    }
  }, [changed]);

  return (
    <div
      ref={frame}
      inert
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 origin-top-left"
      style={{ width: screen.width, height: screen.height, transform: `scale(${scale})` }}
    />
  );
}

export function PagePreview({ onOpen }: { onOpen: (id: string) => void }) {
  const nameOf = useWidgetNames();
  const shown = useShownWidgets();
  const ids = shown.map(({ id }) => id);
  const rects = useWidgetRects(ids, MEASURE_GAP);

  const screen = screenSize();

  const groupsFirst = [
    ...shown.filter(({ type }) => type === 'group'),
    ...shown.filter(({ type }) => type !== 'group'),
  ];

  return (
    <PhotoStage
      className="mx-auto h-auto w-full"
      style={{ maxWidth: `calc(${TALLEST} * ${screen.width / screen.height})` }}
    >
      <div className="relative" style={{ aspectRatio: `${screen.width} / ${screen.height}` }}>
        <Miniature changed={rects} />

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
                className="absolute cursor-pointer rounded-[4px] border-0 bg-transparent p-0 transition-shadow duration-150 hover:ring-2 hover:ring-brand"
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
