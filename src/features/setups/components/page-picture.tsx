import { withDefaults, type GroupMember, type Setup } from '@mue/widget-kit/setup';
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

import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import type { Settings } from '@/lib/settings';
import { schema } from '@/lib/settings/schema';

import { Photo } from '@/features/background/components/preview/photo';
import { findRecipePack } from '@/features/custom/api/packs';
import { recipeOf } from '@/features/custom/api/recipe';
import { SampleWidget } from '@/features/custom/components/sample-widget';
import { packId, packName } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { loadGoogleFont } from '@/features/settings/api/look/load';
import { shadeOf } from '@/features/settings/api/theme/theme';
import { pickLook } from '@/features/setups/api/format/look';
import { membersOf } from '@/features/setups/api/format/members';
import { completeSettings, typeOf } from '@/features/setups/api/read/clean';
import { backdropOf, coloursOf } from '@/features/setups/components/setup-preview';
import { placementStyle } from '@/features/widgets/api/geometry';
import { boxPadding, pageVars, widgetVars } from '@/features/widgets/appearance';
import { dragOffset } from '@/features/widgets/components/frame/drag-offset';
import { screenSize } from '@/features/widgets/editor/measure';
import { Sample } from '@/features/widgets/gallery/entries/widget-picture';
import { WidgetGroup } from '@/features/widgets/group/widget-group';
import { WIDGETS } from '@/features/widgets/registry/registry';
import { VIEWS } from '@/features/widgets/registry/views';

const SCREEN = { width: 1280, height: 800 };
const SMALLEST_SCREEN = 1024;

const textSize = ({ width, height }: typeof SCREEN) => 10 + Math.min(width, height) * 0.02;

function pictureScreen() {
  const screen = screenSize();

  return screen.width >= SMALLEST_SCREEN && screen.width > screen.height ? screen : SCREEN;
}

function usePictureFont(family?: string) {
  const offline = useOffline();

  useEffect(() => {
    if (family && !offline) {
      loadGoogleFont(family, `widgetfont-${family}`);
    }
  }, [family, offline]);
}

const COLUMNS = {
  left: 'left-4 items-start text-left',
  center: 'inset-x-0 items-center',
  right: 'right-4 items-end text-right',
} as const;

type Font = Settings['app']['widgetFont'];
type PieceProps = {
  widget: GroupMember & { items?: GroupMember[] };
  packs: MarketplaceItem[];
  authors: boolean;
};

const fontRule = (font: Font | undefined, selector: string) => {
  return font?.family
    ? `${selector} { font-family: '${font.family}', 'Lexend Deca', sans-serif !important; font-weight: ${font.weight || 'inherit'}; }`
    : '';
};

function Contents({ widget, packs, authors }: PieceProps) {
  const type = typeOf(widget);

  if (type === 'group') {
    return (
      <WidgetGroup position={null} empty={false}>
        {(widget.items ?? []).map((item, index) => (
          <Piece key={index} widget={item} packs={packs} authors={authors} />
        ))}
      </WidgetGroup>
    );
  }

  if (type === 'custom') {
    const id = String(widget.settings?.recipe ?? '');
    const pack = packs.find((item) => packId(item) === id) ?? findRecipePack(id);
    const recipe = recipeOf(pack);

    return pack && recipe && <SampleWidget recipe={recipe} title={packName(pack)} />;
  }

  const Component = VIEWS[type].component;

  return Component && <Component preview />;
}

function Piece({ widget, packs, authors }: PieceProps) {
  const t = useT();
  const [id] = useState(() => crypto.randomUUID());

  const type = typeOf(widget);
  const { boxed = false, sample } = WIDGETS[type];
  const sharing: Record<string, string> = WIDGETS[type].sharing;

  const settings = {
    ...completeSettings(widget),
    ...Object.fromEntries(
      Object.entries(sample?.(t) ?? {}).filter(([key]) => {
        return sharing[key] !== 'look' && !(key in (widget.settings ?? {}));
      }),
    ),
  };

  const quotes = (settings as Partial<Settings['quote']>).custom;

  if (type === 'quote' && quotes && (authors || widget.settings?.authorDetails === false)) {
    Object.assign(settings, { custom: quotes.map((quote) => ({ ...quote, author: '' })) });
  }

  const { surface, colour, font } = settings as Partial<Settings['time']>;
  const inBox = typeof boxed === 'function' ? boxed(settings) : boxed;
  const box = inBox && surface?.custom && surface.background !== 'none';

  usePictureFont(font?.family);

  return (
    <div
      data-piece={id}
      data-sized={widget.width ? true : undefined}
      className={cn(
        'flex flex-col',
        widget.width ? 'items-stretch' : 'items-center',
        box && 'glass box-border',
      )}
      style={
        {
          ...widgetVars({ colour, surface }),
          ...(box && { padding: boxPadding(surface) }),
          width: widget.width,
          height: widget.height,
        } as CSSProperties
      }
    >
      <style>{fontRule(font, `[data-piece='${id}'] *`)}</style>

      <Sample type={type} settings={settings}>
        <Contents widget={widget} packs={packs} authors={authors} />
      </Sample>
    </div>
  );
}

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
                      <Piece key={index} widget={widget} packs={packs} authors={authors} />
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
                    <Piece widget={widget} packs={packs} authors={authors} />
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
