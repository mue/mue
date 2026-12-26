import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { ArrowLeftIcon, XIcon } from 'lucide-react';
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { navigate } from 'wouter/use-hash-location';

import { HeaderSlot } from '@/components/settings/header';
import { useT } from '@/lib/i18n';

import { SCREEN_MARGIN } from '@/features/widgets/api/geometry/anchors';
import { panelTop, type PanelSpot } from '@/features/widgets/api/geometry/panel';
import { screenSize } from '@/features/widgets/editor/measure';
import { UndoButtons } from '@/features/widgets/editor/undo/undo-buttons';
import { isTyping } from '@/features/widgets/editor/undo/use-undo';

export type PanelProps = { place: PanelSpot; hidden: boolean };

type Props = PanelProps & {
  title: string;
  page?: string | null;
  menu?: ReactNode;
  onBack?: () => void;
  children: ReactNode;
};

const panelArea = () => {
  const { width, height } = screenSize();

  return {
    x: SCREEN_MARGIN,
    y: SCREEN_MARGIN,
    width: width - SCREEN_MARGIN * 2,
    height: height - SCREEN_MARGIN * 2,
  };
};

function usePanelHeight() {
  const [content, setContent] = useState<HTMLElement | null>(null);
  const [height, setHeight] = useState<number | null>(null);

  useLayoutEffect(() => {
    if (!content) {
      return;
    }

    const measure = () => setHeight(content.offsetHeight);
    const observer = new ResizeObserver(measure);

    measure();
    observer.observe(content);
    return () => observer.disconnect();
  }, [content]);

  return { height, setContent };
}

const labelOf = (element: Element) => element.textContent || element.ariaLabel;

function useMovingFocus(page: string | null) {
  const body = useRef<HTMLDivElement>(null);
  const previous = useRef(page);
  const opener = useRef<string | null>(null);

  const remember = (event: FocusEvent<HTMLElement>) => {
    if (!page) {
      opener.current = labelOf(event.target);
    }
  };

  const move = useEffectEvent(() => {
    if (page) {
      body.current?.focus();
    } else {
      const buttons = [...(body.current?.querySelectorAll('button') ?? [])];

      buttons.find((button) => labelOf(button) === opener.current)?.focus();
    }
  });

  useEffect(() => {
    if (previous.current !== page) {
      previous.current = page;
      move();
    }
  }, [page]);

  return { body, remember };
}

export function PanelFrame({ title, page = null, menu, place, hidden, onBack, children }: Props) {
  const t = useT();
  const { height, setContent } = usePanelHeight();
  const { body, remember } = useMovingFocus(page);

  const [slot, setSlot] = useState<HTMLElement | null>(null);

  const shown = Math.min(height ?? place.maxHeight, place.maxHeight);

  const returnToWidget = (event: KeyboardEvent<HTMLElement>) => {
    const [first] = event.currentTarget.querySelectorAll('button:not(:disabled)');
    const atStart = event.target === first || event.target === body.current;

    if (event.key === 'Tab' && event.shiftKey && atStart) {
      event.preventDefault();
      document.querySelector<HTMLElement>('[data-widget-box][aria-pressed="true"]')?.focus();
    }
  };

  const goBack = (event: KeyboardEvent) => {
    const onlyClosedTooltip = document.querySelector('[role="tooltip"]') !== null;
    const handled = event.defaultPrevented && !onlyClosedTooltip;

    if (event.key === 'Escape' && onBack && !isTyping(event.target) && !handled) {
      event.preventDefault();
      onBack();
    }
  };

  return (
    <aside
      data-compact
      data-editor-panel
      aria-label={t('widgets.editor.title')}
      inert={hidden}
      onKeyDown={(event) => {
        returnToWidget(event);
        goBack(event);
      }}
      style={{
        width: place.width,
        height: height === null ? undefined : shown,
        maxHeight: place.maxHeight,
        left: place.x,
        top: panelTop(place, shown, panelArea()),
      }}
      className={cn(
        'settings fixed z-100 box-border overflow-hidden rounded-[14px] bg-background text-foreground shadow-[0_24px_60px_-20px_rgb(0_0_0/60%)] ring-1 ring-border transition-[opacity,height,top] duration-200 ease-out animate-in fade-in motion-reduce:transition-none',
        hidden && 'opacity-0',
      )}
    >
      <div
        ref={setContent}
        className="flex flex-col"
        style={{ minHeight: height === null ? undefined : shown, maxHeight: place.maxHeight }}
      >
        <header className="flex h-11 shrink-0 items-center gap-0.5 border-0 border-b border-solid border-border ps-3 pe-1.5">
          {onBack && (
            <IconButton
              variant="ghost"
              size="sm"
              label={t('common.navigation.back')}
              onClick={onBack}
              className="-ms-2 me-1 rtl:-scale-x-100"
            >
              <ArrowLeftIcon />
            </IconButton>
          )}

          <div ref={setSlot} className={cn('min-w-0 flex-1', title && 'hidden')} />
          {title && (
            <h1 className="m-0 min-w-0 flex-1 truncate text-[14px] font-semibold">{title}</h1>
          )}

          <UndoButtons />
          {menu}

          <IconButton
            variant="ghost"
            size="sm"
            label={t('common.actions.close')}
            onClick={() => navigate('/')}
          >
            <XIcon />
          </IconButton>
        </header>

        <HeaderSlot value={slot}>
          <div
            key={page}
            ref={body}
            data-panel-body
            tabIndex={-1}
            onFocus={remember}
            className="flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto p-3 outline-none duration-200 animate-in fade-in motion-reduce:animate-none"
          >
            {children}
          </div>
        </HeaderSlot>
      </div>
    </aside>
  );
}
