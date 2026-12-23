import { iconButtonStyles } from '@mue/ui/button';
import { inputStyles } from '@mue/ui/input';
import { panelRowsStyles, panelStyles } from '@mue/ui/panel';

export const titleStyle = 'text-[18px] font-semibold text-foreground';
export const subtitleStyle = 'text-[14px] text-muted-foreground';
export const linkStyle = 'cursor-pointer text-[14px] text-brand-ink no-underline hover:underline';
export const fieldLabel = 'text-(length:--text-label) font-medium text-muted-foreground';

export const field = inputStyles;

export const panel = panelStyles;
export const panelRows = `${panelStyles} ${panelRowsStyles}`;

export const lateFade = '[animation:fadeIn_0.2s_ease-out_0.3s_backwards]';

export const emptyItems = 'grid size-full place-items-center';
export const emptyMessage =
  'grid place-items-center gap-[5px] p-[50px] [&_button]:flex [&_button]:flex-row [&_svg]:m-[10px] [&_svg]:text-[70px]';

export const emptyNewMessage =
  'flex max-w-[360px] flex-col items-center gap-1.5 text-center select-none [&>svg]:mb-2 [&>svg]:text-[32px] [&>svg]:text-muted-foreground';

export const smallModal = 'box-border flex w-[360px] max-w-[90vw] flex-col gap-4 bg-background p-5';
export const modalHeader = 'flex flex-row items-center justify-between gap-3';
export const closeButton = iconButtonStyles({ variant: 'ghost', size: 'sm' });

export const modalFooter = 'flex flex-row justify-end gap-2';
