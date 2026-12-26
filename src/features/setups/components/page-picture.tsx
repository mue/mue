import { withDefaults, type Setup } from '@mue/widget-kit/setup';
import { cn } from 'cn';
import {
  Suspense,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';

import { schema } from '@/lib/settings/schema';

import { Photo } from '@/features/background/components/preview/photo';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { shadeOf } from '@/features/settings/api/theme/theme';
import { pickLook } from '@/features/setups/api/format/look';
import { membersOf } from '@/features/setups/api/format/members';
import { fontRule, PictureWidget } from '@/features/setups/components/page-picture-widget';
import { backdropOf, coloursOf } from '@/features/setups/components/setup-preview';
import { usePictureFont } from '@/features/setups/hooks/use-picture-font';
import { placementStyle } from '@/features/widgets/api/geometry/anchors';
import { pageVars } from '@/features/widgets/appearance';
import { dragOffset } from '@/features/widgets/components/frame/drag-offset';
import { screenSize } from '@/features/widgets/editor/measure';

const SCREEN = { width: 1280, height: 800 };
const SMALLEST_SCREEN = 1024;

const textSize = ({ width, height }: typeof SCREEN) => 10 + Math.min(width, height) * 0.02;

function pictureScreen() {
  const screen = screenSize();

  return screen.width >= SMALLEST_SCREEN && screen.width > screen.height ? screen : SCREEN;
}

const COLUMNS = {
  left: 'left-4 items-start text-left',
  center: 'inset-x-0 items-center',
  right: 'right-4 items-end text-right',
} as const;

function Shown({ onShow }: { onShow: () => void }) {
  const show = useEffectEvent(onShow);

  useEffect(() => show(), []);

  return null;
}

type Props = {
  setup: Setup;
  packs?: MarketplaceItem[];
  look?: ReturnType<typeof pickLook>;
  label: string;
  ownScreen?: boolean;
  className?: string;
};

const NO_PACKS: MarketplaceItem[] = [];

export function PagePicture({
  setup,
  packs = NO_PACKS,
  look,
  label,
  ownScreen = false,
  className,
}: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [shown, setShown] = useState(false);
  const [id] = useState(() => crypto.randomUUID());
  const [screen] = useState(() => (ownScreen ? pictureScreen() : SCREEN));

  const { background, ...app } = look ?? withDefaults(pickLook(schema), setup.look);
  const { photo, plain, filters } = backdropOf(background);

  const widgets = setup.widgets ?? [];
  const authors = membersOf(widgets).some(({ type }) => type === 'quoteInfo');
  const columns = ['left', 'center', 'right'] as const;

  usePictureFont(app.widgetFont.family);

  useLayoutEffect(() => {
    const element = stage.current!;
    const fit = () => setScale(element.clientWidth / screen.width);
    const observer = new ResizeObserver(fit);

    fit();
    observer.observe(element);
    return () => observer.disconnect();
  }, [screen.width]);

  return (
    <div
      ref={stage}
      role="img"
      aria-label={label}
      className={cn('relative shrink-0 rounded-[12px] bg-muted', className)}
      style={{ aspectRatio: `${screen.width} / ${screen.height}` }}
    >
      <div
        className={cn(
          shadeOf(app),
          'absolute inset-0 isolate overflow-hidden rounded-[inherit] ring-1 ring-white/15',
          shown ? 'page-fade' : 'opacity-0',
        )}
        style={{ ...(coloursOf(app) as CSSProperties), ...(!photo && { background: plain }) }}
      >
        {photo && <Photo filters={filters} />}
        <style>{fontRule(app.widgetFont, `[data-page-picture='${id}'] *`)}</style>

        <div
          inert
          aria-hidden
          data-page-picture={id}
          className="page-copy origin-top-left animate-none! **:animate-none!"
          style={{
            ...screen,
            fontSize: textSize(screen),
            inset: '0 auto auto 0',
            transform: `scale(${scale})`,
          }}
        >
          <div className="widgets-copy size-full" style={pageVars(app.surface, app.widgetColour)}>
            <Suspense fallback={null}>
              {columns.map((column) => (
                <div
                  key={column}
                  className={cn(
                    'absolute inset-y-0 flex flex-col justify-center gap-5',
                    COLUMNS[column],
                  )}
                >
                  {widgets
                    .filter(({ place = 'center' }) => place === column)
                    .map((widget, index) => (
                      <PictureWidget key={index} widget={widget} packs={packs} authors={authors} />
                    ))}
                </div>
              ))}

              {widgets.map(({ place, ...widget }, index) => {
                if (!Array.isArray(place)) {
                  return null;
                }

                const [anchor, x, y] = place;

                return (
                  <div
                    key={index}
                    className={cn('absolute w-max', dragOffset)}
                    style={placementStyle({ anchor, x, y }) as CSSProperties}
                  >
                    <PictureWidget widget={widget} packs={packs} authors={authors} />
                  </div>
                );
              })}
              <Shown onShow={() => setShown(true)} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
