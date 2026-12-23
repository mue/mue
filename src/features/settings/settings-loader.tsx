import { cn } from 'cn';

import { panelRows } from '@/components/classes';

const bar = 'animate-pulse rounded-[6px] bg-muted';

export function SettingsLoader() {
  return (
    <div className="mx-auto flex w-full max-w-[860px] flex-col gap-6">
      <div className={cn(bar, 'h-8 w-44')} />

      <div className={panelRows}>
        {['w-32', 'w-44', 'w-28', 'w-36'].map((width) => (
          <div key={width} className="flex h-15 items-center justify-between px-4">
            <div className={cn(bar, 'h-3.5', width)} />
            <div className={cn(bar, 'h-8 w-28')} />
          </div>
        ))}
      </div>
    </div>
  );
}
