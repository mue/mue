import { useState, type ReactNode } from 'react';
import type { IconType } from 'react-icons';
import { shift, useFloating } from '@floating-ui/react-dom';
import { cn } from 'cn';
import { useNavbarButton } from '@/features/navbar/components/navbar-button';

export const popupButton =
  'glass-button grow p-[11px]! text-[1.3rem]! disabled:cursor-not-allowed disabled:bg-modal!';

export function PopupTitle({ icon: Icon, children }: { icon: IconType; children: ReactNode }) {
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
  icon: IconType;
  label: string;
  pinned: boolean;
  children: ReactNode;
}) {
  const [hovered, setHovered] = useState(false);
  const button = useNavbarButton();
  const { refs, floatingStyles } = useFloating({ placement: 'bottom', middleware: [shift()] });

  return (
    <div
      className="notes relative"
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
    >
      <button
        ref={refs.setReference}
        aria-label={label}
        className={cn('navbarButton', button.className)}
        style={button.style}
        onMouseEnter={() => setHovered(true)}
        onBlur={() => setHovered(false)}
      >
        <Icon className="topicons" />
      </button>
      {(hovered || pinned) && (
        <span
          ref={refs.setFloating}
          className="notesContainer glass rounded-[12px]! p-[15px] text-center text-[1rem]!"
          style={floatingStyles}
        >
          {children}
        </span>
      )}
    </div>
  );
}
