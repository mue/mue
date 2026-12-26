import { cn } from 'cn';
import { PinIcon, type LucideIcon } from 'lucide-react';
import { Popover } from 'radix-ui';
import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { useStore } from 'zustand';

import { GlassAction } from '@/components/ui/glass-action';
import { useT } from '@/lib/i18n';
import { useSetting, useWidgetScope } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

import { PILL_ROOM } from '@/features/widgets/api/geometry/buttons';
import { useScopedLook, usePageLook } from '@/features/widgets/components/frame/use-widget-look';
import { useGlassButton } from '@/features/widgets/components/popup/button-widget';
import { Reveal } from '@/features/widgets/components/popup/reveal';
import { usePillRoom } from '@/features/widgets/components/popup/use-pill-room';
import { useEditorRoute } from '@/features/widgets/editor/route';
import { useWidgetNames } from '@/features/widgets/registry/widget-types';
import type { WidgetType } from '@/features/widgets/settings';

const OPEN_DELAY = 100;
const CLOSE_DELAY = 200;
const POPUP_GAP = 8;

type Pin = { pinned: boolean; toggle: () => void };

const PinContext = createContext<Pin | null>(null);

export const useInPopup = () => use(PinContext) !== null;

export function PopupPin() {
  const t = useT();
  const pin = use(PinContext);

  if (!pin) {
    return null;
  }

  return (
    <GlassAction
      label={t('quicklinks.widget.pin')}
      aria-pressed={pin.pinned}
      className={cn(pin.pinned && 'text-brand-ink hover:text-brand-ink [&_svg]:fill-current')}
      onClick={pin.toggle}
    >
      <PinIcon />
    </GlassAction>
  );
}

type Props = {
  type: WidgetType;
  icon: LucideIcon;
  zoom: number;
  hidden: boolean;
  pinned: boolean;
  onPin: (pinned: boolean) => void;
  focusOn: string;
  typing?: boolean;
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
  children: ReactNode;
};

export function ButtonPopup({
  type,
  icon: Icon,
  zoom,
  hidden,
  pinned,
  onPin,
  focusOn,
  typing = false,
  onKeyDown,
  children,
}: Props) {
  const id = useWidgetScope() ?? type;
  const nameOf = useWidgetNames();
  const { open: editing } = useEditorRoute();
  const maximised = useStore(uiStore, (state) => state.maximised);
  const renaming = useStore(uiStore, (state) => state.renaming === id);
  const widgets = useSetting('widgets.items');
  const button = useGlassButton(zoom);
  const pageLook = usePageLook();
  const { style: look } = useScopedLook(type);

  const [opened, setOpened] = useState<'hover' | 'click' | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const enterOnOpen = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const open = !editing && !maximised && (pinned || renaming || opened !== null);
  const name = nameOf(id);

  const { room, measure } = usePillRoom();

  const gaps = {
    '--gap-below': `${room.above ? POPUP_GAP : PILL_ROOM}px`,
    '--gap-above': `${room.below ? POPUP_GAP : PILL_ROOM}px`,
  } as CSSProperties;

  const place = useEffectEvent(() => measure(trigger.current));

  useEffect(() => () => clearTimeout(timer.current), []);

  useLayoutEffect(() => place(), [open, widgets]);

  const show = (how: typeof opened) => {
    clearTimeout(timer.current);
    setOpened(how);
  };

  const enter = () => {
    const first = content.current?.querySelector<HTMLElement>(focusOn);

    enterOnOpen.current = !first;
    first?.focus();
  };

  const leave = () => {
    trigger.current?.focus();
    show(null);
  };

  const dismiss = () => {
    if (content.current?.contains(document.activeElement)) {
      leave();
    } else {
      show(null);
    }
  };

  const hover = (event: PointerEvent, next: 'hover' | null) => {
    if (event.pointerType !== 'mouse' || editing) {
      return;
    }

    clearTimeout(timer.current);

    timer.current = setTimeout(
      () => setOpened((current) => (current === 'click' ? current : next)),
      next ? OPEN_DELAY : CLOSE_DELAY,
    );
  };

  const onTriggerKey = (event: KeyboardEvent) => {
    const { key, shiftKey } = event;
    const entersOpen = open && key === 'Tab' && !shiftKey;

    if (key === 'ArrowDown' || entersOpen) {
      event.preventDefault();
      show('click');
      enter();
    }
  };

  const onContentKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const { key, shiftKey, currentTarget } = event;
    const active = document.activeElement as HTMLElement;

    if (key === 'Escape') {
      leave();
      return;
    }

    if (key === 'Tab') {
      event.stopPropagation();

      const stops = [...currentTarget.querySelectorAll<HTMLElement>('a, button, input, textarea')];

      if (active === stops.at(shiftKey ? 0 : -1)) {
        leave();
      }

      if (active === stops[0] && shiftKey) {
        event.preventDefault();
      }

      return;
    }

    onKeyDown?.(event);
  };

  const toggle = () => {
    show(pinned ? 'click' : null);
    onPin(!pinned);
  };

  return (
    <Reveal
      hover={hidden}
      shown={open}
      className={`${type.toLowerCase()}-button`}
      onPointerEnter={(event) => hover(event, 'hover')}
      onPointerLeave={(event) => hover(event, null)}
    >
      <Popover.Root open={open} onOpenChange={(next) => show(next ? 'click' : null)}>
        <Popover.Anchor asChild>
          <button
            ref={trigger}
            type="button"
            aria-label={name}
            aria-haspopup="dialog"
            aria-expanded={open}
            className={button.className}
            style={button.style}
            onKeyDown={onTriggerKey}
            onClick={({ detail }) => {
              const keyboard = detail === 0;
              const closes = opened === 'click' && !keyboard;

              show(closes ? null : 'click');

              if (keyboard || (typing && !closes)) {
                enter();
              }
            }}
          >
            <Icon className="topicons" />
          </button>
        </Popover.Anchor>

        <Popover.Portal>
          <Popover.Content
            ref={content}
            aria-label={name}
            collisionPadding={8}
            data-widget-popup={id}
            data-widget-type={type}
            style={{ ...pageLook, ...look, ...gaps }}
            onKeyDown={onContentKey}
            onPointerDown={typing ? () => show('click') : undefined}
            onEscapeKeyDown={(event) => {
              if (renaming) {
                event.preventDefault();
              } else {
                dismiss();
              }
            }}
            onInteractOutside={(event) => {
              if (trigger.current?.contains(event.target as Node)) {
                event.preventDefault();
              }
            }}
            onOpenAutoFocus={(event) => {
              event.preventDefault();

              if (enterOnOpen.current) {
                enter();
              }
            }}
            onCloseAutoFocus={(event) => event.preventDefault()}
            className="z-20 outline-hidden data-[side=bottom]:pt-(--gap-below) data-[side=top]:pb-(--gap-above)"
          >
            <PinContext value={{ pinned, toggle }}>{children}</PinContext>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </Reveal>
  );
}
