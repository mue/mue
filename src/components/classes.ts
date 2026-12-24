import { inputStyles } from '@mue/ui/input';
import { panelRowsStyles, panelStyles } from '@mue/ui/panel';

export const titleStyle = 'text-[18px] font-semibold text-foreground';
export const subtitleStyle = 'text-[14px] text-muted-foreground';
export const linkStyle = 'cursor-pointer text-[14px] text-brand-ink no-underline hover:underline';
export const fieldLabel = 'text-(length:--text-label) font-medium text-muted-foreground';

export const field = inputStyles;

export const panel = panelStyles;
export const panelRows = `${panelStyles} ${panelRowsStyles}`;

export { cardStyles as card } from '@mue/ui/pack-card';
export const cardGrid = 'grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4';

export const lateFade = '[animation:fadeIn_0.2s_ease-out_0.3s_backwards]';

export const emptyItems = 'grid size-full place-items-center';
export const emptyMessage =
  'grid place-items-center gap-[5px] p-[50px] [&_button]:flex [&_button]:flex-row [&_svg]:m-[10px] [&_svg]:text-[70px]';

export const emptyNewMessage =
  'flex max-w-[360px] flex-col items-center gap-1.5 text-center select-none [&>svg]:mb-2 [&>svg]:text-[32px] [&>svg]:text-muted-foreground';

export const smallModal = 'box-border flex w-[360px] max-w-[90vw] flex-col gap-4 bg-background p-5';
export const modalHeader = 'flex flex-row items-center justify-between gap-3';

export const pageScroll =
  'overflow-y-auto ps-8 pe-6 pt-6 pb-8 [scrollbar-gutter:stable] max-md:px-4';
export const pageTabs = 'page-tabs px-5 max-md:px-1';
export const stickyPageTabs = `${pageTabs} sticky -top-6 z-2 -mt-6 -ms-8 -me-6 bg-background max-md:-mx-4`;

export const modalFooter = 'flex flex-row justify-end gap-2';

export const glassIconButton =
  'grid size-8 shrink-0 cursor-pointer place-items-center rounded-(--radius-control) border-0 bg-transparent p-0 text-[16px] text-glass-muted transition-colors duration-150 not-aria-disabled:hover:bg-glass-foreground/10 not-aria-disabled:hover:text-glass-foreground focus-visible:ring-2 focus-visible:ring-glass-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-40';

export const glassAction =
  'flex h-9 flex-1 cursor-pointer items-center justify-center rounded-[10px] border-0 bg-glass-foreground/8 p-0 text-[17px] text-inherit transition-colors duration-150 hover:bg-glass-foreground/16 focus-visible:ring-2 focus-visible:ring-glass-foreground';
