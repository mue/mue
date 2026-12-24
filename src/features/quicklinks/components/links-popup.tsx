import { cn } from 'cn';
import { LayoutGridIcon, PinIcon, PlusIcon } from 'lucide-react';
import { Popover } from 'radix-ui';
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { Button } from '@/components/ui/button';
import { GlassAction } from '@/components/ui/glass-action';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

import { nextLink } from '@/features/quicklinks/api/next-link';
import { LinkList } from '@/features/quicklinks/components/link-list';
import { postEvent } from '@/features/stats/api/stats';
import { PILL_ROOM } from '@/features/widgets/api/geometry';
import { useGlassButton } from '@/features/widgets/components/button-widget';
import { Reveal } from '@/features/widgets/components/reveal';
import { usePillRoom } from '@/features/widgets/components/use-pill-room';
import { useEditorRoute } from '@/features/widgets/editor/route';
import { useWidgetNames } from '@/features/widgets/widget-types';

const OPEN_DELAY = 100;
const CLOSE_DELAY = 200;
const POPUP_GAP = 8;

const isRtl = () => document.documentElement.dir === 'rtl';

export function LinksPopup() {
  const t = useT();
  const id = useWidgetScope() ?? 'quicklinks';
  const nameOf = useWidgetNames();
  const { setSetting } = useSettingActions();
  const { open: editing } = useEditorRoute();
  const maximised = useStore(uiStore, (state) => state.maximised);

  const links = useSetting('quicklinks.links');
  const layout = useSetting('quicklinks.layout');
  const columns = useSetting('quicklinks.gridColumns');
  const pinned = useSetting('quicklinks.pinned');
  const hidden = useSetting('quicklinks.hover');
  const widgets = useSetting('widgets.items');
  const button = useGlassButton(useSetting('quicklinks.zoom'));

  const [opened, setOpened] = useState<'hover' | 'click' | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const enterOnOpen = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const open = !editing && !maximised && (pinned || opened !== null);
  const fixedColumns = layout === 'grid' && columns !== 'auto';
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
    const first = content.current?.querySelector<HTMLElement>('a, [data-empty] button');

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

      const stops = [...currentTarget.querySelectorAll<HTMLElement>('a, button')];

      if (active === stops.at(shiftKey ? 0 : -1)) {
        leave();
      }

      if (active === stops[0] && shiftKey) {
        event.preventDefault();
      }

      return;
    }

    const targets = [...currentTarget.querySelectorAll<HTMLElement>('a')];

    const next = nextLink(
      targets.map((target) => target.getBoundingClientRect()),
      targets.indexOf(active),
      key,
      isRtl(),
    );

    if (next !== null) {
      event.preventDefault();
      targets[next]?.focus();
    }
  };

  const pin = () => {
    postEvent('feature', 'Quicklinks pin');
    show(pinned ? 'click' : null);
    setSetting('quicklinks.pinned', !pinned);
  };

  return (
    <Reveal
      hover={hidden}
      shown={open}
      className="quicklinks-button"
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

              show(opened === 'click' && !keyboard ? null : 'click');

              if (keyboard) {
                enter();
              }
            }}
          >
            <LayoutGridIcon className="topicons" />
          </button>
        </Popover.Anchor>

        <Popover.Portal>
          <Popover.Content
            ref={content}
            aria-label={name}
            collisionPadding={8}
            data-links-popup={id}
            style={gaps}
            onKeyDown={onContentKey}
            onEscapeKeyDown={dismiss}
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
            <div
              className={cn(
                'glass box-border flex max-h-[min(65vh,calc(var(--radix-popover-content-available-height)-30px))] max-w-[calc(100vw-16px)] flex-col overflow-hidden text-[14px]',
                fixedColumns ? 'w-max min-w-[220px]' : 'w-[320px]',
              )}
            >
              <div className="flex shrink-0 items-center gap-2 py-2 ps-4 pe-2">
                <span className="me-auto min-w-0 truncate text-[15px] font-medium select-none">
                  {name}
                </span>

                <GlassAction
                  label={t('quicklinks.widget.pin')}
                  aria-pressed={pinned}
                  className={cn(
                    pinned && 'text-brand-ink hover:text-brand-ink [&_svg]:fill-current',
                  )}
                  onClick={pin}
                >
                  <PinIcon />
                </GlassAction>
              </div>

              {links.length > 0 ? (
                <div className="min-h-0 overflow-auto px-3 pt-2 pb-4">
                  <LinkList popup />
                </div>
              ) : (
                <div data-empty className="flex flex-col items-center gap-4 px-4 pt-4 pb-6">
                  <p className="m-0 text-center text-[14px] text-glass-muted select-none">
                    {t('quicklinks.settings.empty')}
                  </p>

                  <Button
                    onClick={() => navigate(`/settings/widgets/${id}`)}
                    icon={<PlusIcon />}
                    label={t('quicklinks.settings.add_link')}
                  />
                </div>
              )}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </Reveal>
  );
}
