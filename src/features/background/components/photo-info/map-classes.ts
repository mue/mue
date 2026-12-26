import { cn } from 'cn';

export const mapSection = (compact?: boolean) => {
  return cn('relative w-full', compact && 'w-auto shrink-0');
};

export const mapContainer = (compact?: boolean, crosshair?: boolean) => {
  return cn(
    'relative h-[170px] w-full overflow-hidden bg-modal-secondary [&_.maplibregl-canvas]:opacity-0 [&_.maplibregl-canvas]:transition-[filter,opacity] [&_.maplibregl-canvas]:duration-500 motion-reduce:[&_.maplibregl-canvas]:transition-none data-loaded:[&_.maplibregl-canvas]:opacity-100',
    compact && 'size-[46px] box-border rounded-[8px] border border-solid border-glass-ring',
    crosshair &&
      "[&_.maplibregl-marker]:hidden before:pointer-events-none before:absolute before:top-1/2 before:left-1/2 before:z-1 before:h-[1.5px] before:w-[18px] before:-translate-1/2 before:rounded-[1px] before:bg-white/92 before:shadow-[0_0_3px_rgb(0_0_0/40%)] before:content-[''] after:pointer-events-none after:absolute after:top-1/2 after:left-1/2 after:z-1 after:h-[18px] after:w-[1.5px] after:-translate-1/2 after:rounded-[1px] after:bg-white/92 after:shadow-[0_0_3px_rgb(0_0_0/40%)] after:content-['']",
    crosshair && compact && 'before:w-3 after:h-3',
  );
};
