import { type Setup, withDefaults } from '@mue/widget-kit/setup';
import { cn } from 'cn';
import {
  type CSSProperties,
  Suspense,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { schema } from '@/lib/settings/schema';

import { Photo } from '@/features/background/components/preview/photo';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { ORANGE, shadeOf, themeColours } from '@/features/settings/api/theme/theme';
import { pickLook } from '@/features/setups/api/format/look';
import { membersOf } from '@/features/setups/api/format/members';
import { fontRule, PictureWidget } from '@/features/setups/components/page-picture-widget';
import { usePictureFont } from '@/features/setups/hooks/use-picture-font';
import { placementStyle } from '@/features/widgets/api/geometry/anchors';
import { pageVars } from '@/features/widgets/appearance';
import { dragOffset } from '@/features/widgets/components/frame/drag-offset';
import { screenSize } from '@/features/widgets/editor/measure';

const SCREEN = { width: 1280, height: 800 };
const SMALLEST_SCREEN = 1024;
const CLOSE_UP_ROOM = 32;

const DARK = { '--card': 'rgb(0 0 0 / 70%)', '--border': '#484848' };
const LIGHT = { '--card': 'rgb(255 255 255 / 75%)', '--border': '#e7e3e9' };

const GRADIENT = 'linear-gradient(135deg, #3b4a6b, #8a5a83)';

type Look = Parameters<typeof themeColours>[0];

const coloursOf = (look: Look) => {
  const colours: Record<string, string> = { '--brand': ORANGE, ...themeColours(look) };
  const card = shadeOf(look) === 'dark' ? DARK : LIGHT;

  return { ...card, ...colours, ...(colours['--glass'] && { '--card': colours['--glass'] }) };
};

type Background = ReturnType<typeof pickLook>['background'];

function backdropOf(background: Background) {
  const { enabled, type, colour, blur, brightness, filter, filterAmount } = background;

  return {
    photo: enabled && (type === 'photo_pack' || type === 'custom'),
    plain: !enabled ? '#2e2e2e' : type === 'colour' ? colour : GRADIENT,
    filters: { blur, brightness, filter, amount: filterAmount },
  };
}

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
  closeUp?: boolean;
  className?: string;
};

const NO_PACKS: MarketplaceItem[] = [];

export function PagePicture({
  setup,
  packs = NO_PACKS,
  look,
  label,
  ownScreen = false,
  closeUp = false,
  className,
}: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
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
    const inner = content.current;

    const fit = () => {
      if (!inner) {
        setScale(element.clientWidth / screen.width);
        return;
      }

      if (inner.offsetWidth && inner.offsetHeight) {
        const across = (element.clientWidth - CLOSE_UP_ROOM) / inner.offsetWidth;
        const down = (element.clientHeight - CLOSE_UP_ROOM) / inner.offsetHeight;

        setScale(Math.min(1, across, down));
      }
    };

    const observer = new ResizeObserver(fit);

    fit();
    observer.observe(element);

    if (inner) {
      observer.observe(inner);
    }

    return () => observer.disconnect();
  }, [screen.width, closeUp]);

  return (
    <div
      ref={stage}
      role="img"
      aria-label={label}
      className={cn('relative shrink-0 rounded-[12px] bg-muted', className)}
      style={{ aspectRatio: closeUp ? '16 / 10' : `${screen.width} / ${screen.height}` }}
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
          className={cn(
            'page-copy animate-none! **:animate-none!',
            closeUp ? '-translate-1/2' : 'origin-top-left',
          )}
          style={{
            ...screen,
            fontSize: textSize(screen),
            inset: closeUp ? '50% auto auto 50%' : '0 auto auto 0',
            transform: `scale(${scale})`,
          }}
        >
          <div className="widgets-copy size-full" style={pageVars(app.surface, app.widgetColour)}>
            <Suspense fallback={null}>
              {closeUp ? (
                <div ref={content} className="flex w-max flex-col items-center gap-5 self-center">
                  {widgets.map((widget, index) => (
                    <PictureWidget
                      key={index}
                      opened
                      widget={widget}
                      packs={packs}
                      authors={authors}
                      size={app.widgetSize}
                    />
                  ))}
                </div>
              ) : (
                <>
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
                          <PictureWidget
                            key={index}
                            widget={widget}
                            packs={packs}
                            authors={authors}
                            size={app.widgetSize}
                          />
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
                        <PictureWidget
                          widget={widget}
                          packs={packs}
                          authors={authors}
                          size={app.widgetSize}
                        />
                      </div>
                    );
                  })}
                </>
              )}

              <Shown onShow={() => setShown(true)} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
