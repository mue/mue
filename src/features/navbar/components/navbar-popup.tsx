import { cn } from 'cn';
import { PinIcon, type LucideIcon } from 'lucide-react';
import { Popover } from 'radix-ui';
import {
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { glassIconButton } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';

import { useNavbarButton } from '@/features/navbar/components/navbar-button';
import { postEvent } from '@/features/stats/api/stats';

const PIN_EVENTS = { notes: 'Notes pin', todo: 'Todo pin', apps: 'Apps pin' };

export const popupEmpty = 'm-0 px-4 py-8 text-center text-[14px] text-glass-muted select-none';

export function PopupAction({
  label,
  className,
  ...props
}: { label: string } & ComponentProps<'button'>) {
  return (
    <Hint label={label}>
      <button
        type="button"
        aria-label={label}
        className={cn(glassIconButton, className)}
        {...props}
      />
    </Hint>
  );
}

function isTyping(container: HTMLElement) {
  const active = document.activeElement;

  return container.contains(active) && Boolean(active?.matches('input, textarea'));
}

export function NavbarPopup({
  name,
  icon: Icon,
  label,
  subtitle,
  actions,
  children,
}: {
  name: keyof typeof PIN_EVENTS;
  icon: LucideIcon;
  label: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const pinned = useSetting(`navbar.${name}.pinned`);
  const button = useNavbarButton();

  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dismissing = useRef(false);

  const pin = () => {
    postEvent('feature', PIN_EVENTS[name]);
    setSetting(`navbar.${name}.pinned`, !pinned);
  };

  const onFocus = () => {
    if (!dismissing.current) {
      setOpen(true);
    }
  };

  const dismiss = () => {
    dismissing.current = true;
    trigger.current?.focus();
    dismissing.current = false;
    setOpen(false);
  };

  const leaveWithTab = (event: KeyboardEvent) => {
    if (event.key === 'Tab') {
      event.stopPropagation();
    }
  };

  const onMouseLeave = (event: MouseEvent<HTMLDivElement>) => {
    if (!isTyping(event.currentTarget)) {
      setOpen(false);
    }
  };

  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    const { currentTarget, relatedTarget } = event;

    if (!currentTarget.contains(relatedTarget) && !currentTarget.matches(':hover')) {
      setOpen(false);
    }
  };

  return (
    <div
      className="notes relative focus-within:z-10 hover:z-10"
      onMouseLeave={onMouseLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      onContextMenu={() => setOpen(false)}
    >
      <Popover.Root open={open || pinned} onOpenChange={setOpen}>
        <Popover.Anchor asChild>
          <button
            ref={trigger}
            aria-label={label}
            aria-expanded={open || pinned}
            className={cn('navbarButton', button.className)}
            style={button.style}
            onMouseEnter={() => setOpen(true)}
            onClick={() => setOpen(true)}
          >
            <Icon className="topicons" />
          </button>
        </Popover.Anchor>

        <Popover.Content
          aria-label={label}
          collisionPadding={8}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={dismiss}
          className="data-[side=bottom]:pt-2 data-[side=top]:pb-2"
        >
          <div
            onKeyDown={leaveWithTab}
            className="notesContainer glass flex w-[300px] flex-col overflow-hidden text-start text-[14px]"
          >
            <div className="flex items-center gap-0.5 py-2 ps-4 pe-2">
              <div className="me-auto flex min-w-0 items-baseline gap-2 select-none">
                <span className="title truncate text-[15px] font-medium">{label}</span>

                {subtitle && (
                  <span className="subtitle shrink-0 text-[13px] text-glass-muted">{subtitle}</span>
                )}
              </div>

              {actions}

              <PopupAction
                label={t('navbar.widget.todo.pin')}
                aria-pressed={pinned}
                className={cn(pinned && 'text-brand-ink hover:text-brand-ink [&_svg]:fill-current')}
                onClick={pin}
              >
                <PinIcon />
              </PopupAction>
            </div>

            {children}
          </div>
        </Popover.Content>
      </Popover.Root>
    </div>
  );
}
