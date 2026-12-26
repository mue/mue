import { Popover } from 'radix-ui';
import type { CSSProperties, ReactNode } from 'react';

import { SmartIcon } from '@/components/ui/smart-icon';
import { useWidgetScope } from '@/lib/settings';

import { usePageLook, useScopedLook } from '@/features/widgets/components/frame/use-widget-look';

type Props = {
  name: string;
  items: { key: string; name: string; url: string }[];
  size: number;
  children: ReactNode;
};

const SHOWN = 4;

export function Folder({ name, items, size, children }: Props) {
  const id = useWidgetScope() ?? 'quicklinks';
  const pageLook = usePageLook();
  const look = useScopedLook('quicklinks');

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          data-part="folder"
          className="quicklinksfolder flex cursor-pointer flex-col items-center gap-1.5 border-0 bg-transparent p-[5px] text-inherit"
        >
          <span
            className="glass page-fade grid grid-cols-2 place-items-center gap-1 p-2"
            style={
              {
                width: size * 1.7,
                height: size * 1.7,
                boxSizing: 'border-box',
                '--quicklink-icon': `${size * 0.5}px`,
              } as CSSProperties
            }
          >
            {items.slice(0, SHOWN).map((item) => (
              <SmartIcon key={item.key} item={item} size={size * 0.5} />
            ))}
          </span>

          <span className="line-clamp-2 max-w-[90px] text-center leading-[1.2] break-words">
            {name}
          </span>
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          aria-label={name}
          sideOffset={8}
          collisionPadding={8}
          data-widget-popup={id}
          data-widget-type="quicklinks"
          style={{ ...pageLook, ...look.style }}
          className="glass z-20 max-h-[60vh] max-w-[min(420px,calc(100vw-16px))] overflow-y-auto p-4 outline-hidden"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
