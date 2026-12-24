import { cn } from 'cn';
import { ClipboardListIcon, RefreshCwIcon, SettingsIcon } from 'lucide-react';

import { Photo } from '@/features/background/components/photo';

function Backdrop() {
  return (
    <>
      <Photo />
      <span className="absolute inset-0 bg-black/35" />
    </>
  );
}

function MiniWindow({ dark, className }: { dark?: boolean; className?: string }) {
  const line = cn('h-1 rounded-full', dark ? 'bg-paper/25' : 'bg-ink/20');

  return (
    <span
      className={cn(
        'absolute inset-x-[16%] top-5 bottom-0 flex overflow-hidden rounded-t-[8px]',
        dark ? 'bg-ink' : 'bg-paper',
        className,
      )}
    >
      <span className={cn('flex w-1/4 flex-col gap-1.5 p-2', dark ? 'bg-paper/8' : 'bg-ink/5')}>
        <span className={line} />
        <span className={line} />
        <span className={line} />
      </span>

      <span className="flex flex-1 flex-col gap-2.5 p-2.5">
        <span className={cn('h-1.5 w-1/2 rounded-full', dark ? 'bg-paper' : 'bg-ink')} />

        <span className="flex items-center justify-between">
          <span className={cn(line, 'w-1/2')} />
          <span className="h-2 w-3.5 rounded-full bg-brand" />
        </span>

        <span className={cn(line, 'w-1/3')} />
      </span>
    </span>
  );
}

export function ThemePreview({ theme }: { theme: 'auto' | 'light' | 'dark' }) {
  return (
    <>
      <Backdrop />
      <MiniWindow dark={theme === 'dark'} />

      {theme === 'auto' && (
        <MiniWindow dark className="[clip-path:polygon(60%_0,100%_0,100%_100%,40%_100%)]" />
      )}
    </>
  );
}

export function StylePreview({ legacy }: { legacy: boolean }) {
  const button = legacy ? 'glass-button-plain' : 'glass-button';

  return (
    <>
      <Backdrop />

      <span className="relative flex gap-2">
        {[ClipboardListIcon, RefreshCwIcon, SettingsIcon].map((Icon, index) => (
          <span key={index} className={button}>
            <Icon />
          </span>
        ))}
      </span>
    </>
  );
}

const shadows = {
  new: '[text-shadow:0_0_25px_rgb(0_0_0/30%)]',
  old: '[text-shadow:0_0_25px_rgb(0_0_0/30%)] [filter:drop-shadow(2px_2px_0_#111c)]',
  none: '',
};

export function ShadowPreview({ shadow }: { shadow: keyof typeof shadows }) {
  return (
    <>
      <Backdrop />

      <span className={cn('relative text-[36px] font-semibold text-white', shadows[shadow])}>
        12:34
      </span>
    </>
  );
}
