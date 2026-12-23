import { cn } from 'cn';
import { type LucideIcon } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useState, type ReactNode } from 'react';

import { useNavbarButton } from '@/features/navbar/components/navbar-button';

export const popupButton =
  'glass-button grow p-[11px]! text-[1.3rem]! disabled:cursor-not-allowed disabled:bg-modal!';

export function PopupTitle({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="glass flex h-[50px] flex-row items-center justify-center gap-[5px] rounded-[12px] select-none [&>svg]:text-[1.5rem]">
      <Icon />
      <span>{children}</span>
    </div>
  );
}

export function NavbarPopup({
  icon: Icon,
  label,
  pinned,
  children,
}: {
  icon: LucideIcon;
  label: string;
  pinned: boolean;
  children: ReactNode;
}) {
  const button = useNavbarButton();
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="notes relative"
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
    >
      <Popover.Root open={hovered || pinned} onOpenChange={setHovered}>
        <Popover.Anchor asChild>
          <button
            aria-label={label}
            className={cn('navbarButton', button.className)}
            style={button.style}
            onMouseEnter={() => setHovered(true)}
            onBlur={() => setHovered(false)}
          >
            <Icon className="topicons" />
          </button>
        </Popover.Anchor>

        <Popover.Content
          aria-label={label}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          className="notesContainer glass rounded-[12px]! p-[15px] text-center text-[1rem]!"
        >
          {children}
        </Popover.Content>
      </Popover.Root>
    </div>
  );
}
