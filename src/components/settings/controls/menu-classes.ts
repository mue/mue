import { field } from '@/components/classes';

export const menuField = `${field} flex max-w-full cursor-pointer items-center justify-between gap-2 pe-2.5 text-start data-[state=open]:ring-border`;

export const menuContent =
  'z-9999 box-border overflow-hidden rounded-[12px] bg-popover text-[14px] text-popover-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/35%)] ring-1 ring-border duration-150 ease-out data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0';

export const menuList =
  'max-h-[260px] overflow-x-hidden overflow-y-auto p-1 [scrollbar-width:thin]';

export const menuOption =
  'flex min-h-9 box-border cursor-pointer items-center justify-between gap-3 rounded-[8px] px-2.5 py-1.5 outline-none select-none data-highlighted:bg-secondary data-[selected=true]:bg-secondary';

export const menuCheck = 'shrink-0 text-[16px] text-brand-ink';
export const menuChevron = 'shrink-0 text-[16px] text-muted-foreground';
