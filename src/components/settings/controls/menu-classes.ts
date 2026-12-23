export const menuField =
  'box-border flex min-h-14 w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] border border-solid border-modal-active bg-modal px-4 text-start text-[1rem] text-glass-foreground transition-all duration-200 outline-none [font-family:inherit] hover:border-glass-foreground focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand';

export const menuContent =
  'z-9999 box-border overflow-hidden rounded-[12px] border border-solid border-modal-active bg-background text-[1rem] text-glass-foreground shadow-[0_4px_12px_rgb(0_0_0/15%)] duration-200 ease-out data-[side=bottom]:slide-in-from-top-2.5 data-[side=top]:slide-in-from-bottom-2.5 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0';

export const menuOption =
  'flex cursor-pointer items-center justify-between gap-2 px-4 py-3 transition-all duration-150 outline-none select-none data-highlighted:bg-modal-active data-highlighted:ps-5 data-[selected=true]:bg-modal-active data-[selected=true]:ps-5';

export const menuCheck =
  'flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-[0.875rem]! text-white';

export const menuChevron = 'shrink-0 text-[1.5rem]! text-glass-muted';
