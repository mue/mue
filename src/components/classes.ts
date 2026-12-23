export const titleStyle = 'text-[18px] font-semibold text-foreground';
export const subtitleStyle = 'text-[14px] text-muted-foreground';
export const linkStyle = 'cursor-pointer text-[14px] text-brand-ink no-underline hover:underline';
export const fieldLabel = 'text-[13px]! font-medium text-muted-foreground';

export const field =
  'box-border h-9 rounded-[10px] border-0 bg-muted px-3 text-[14px] text-foreground ring-1 ring-transparent transition-shadow duration-150 [font-family:inherit] placeholder:text-muted-foreground! hover:ring-border focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-destructive';

export const panel = 'rounded-[12px] bg-card text-card-foreground ring-1 ring-border';
export const panelRows = `${panel} m-0 flex list-none flex-col divide-y divide-border p-0`;

export const emptyItems = 'grid size-full place-items-center';
export const emptyMessage =
  'grid place-items-center gap-[5px] p-[50px] [&_button]:flex [&_button]:flex-row [&_svg]:m-[10px] [&_svg]:text-[70px]';

export const emptyNewMessage =
  'flex max-w-[360px] flex-col items-center gap-1.5 text-center select-none [&>svg]:mb-2 [&>svg]:text-[32px] [&>svg]:text-muted-foreground';

export const smallModal = 'box-border flex w-[360px] max-w-[90vw] flex-col gap-4 bg-background p-5';
export const modalHeader = 'flex flex-row items-center justify-between gap-3';
export const closeButton =
  'grid size-8 shrink-0 cursor-pointer place-items-center rounded-[8px] border-0 bg-transparent p-0 text-[18px] text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring';

export const modalFooter = 'flex flex-row justify-end gap-2';
export const modalInput = `${field} min-w-0 flex-1`;
