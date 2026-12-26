import { cn } from 'cn';
import { ClipboardListIcon, RefreshCwIcon, SettingsIcon } from 'lucide-react';

import { useSetting } from '@/lib/settings';

import { Photo } from '@/features/background/components/preview/photo';
import { readableOn } from '@/features/settings/api/theme/contrast';
import { ORANGE, type Theme } from '@/features/settings/api/theme/theme';

function Backdrop() {
  return (
    <>
      <Photo />
      <span className="absolute inset-0 bg-black/35" />
    </>
  );
}

type WindowColours = { background: string; text?: string; accent: string };

const LIGHT = { background: '#ffffff', text: '#14110f' };
const DARK = { background: '#14110f', text: '#ffffff' };

type MiniWindowProps = { colours: WindowColours; className?: string };

export function MiniWindow({ colours, className }: MiniWindowProps) {
  const { background, text, accent } = colours;
  const line = 'h-1 rounded-full bg-current/25';

  return (
    <span
      data-glide
      style={{ background, color: text || readableOn(background) }}
      className={cn(
        'absolute inset-x-[16%] top-5 bottom-0 flex overflow-hidden rounded-t-[8px]',
        className,
      )}
    >
      <span className="flex w-1/4 flex-col gap-1.5 bg-current/7 p-2">
        <span className={line} />
        <span className={line} />
        <span className={line} />
      </span>

      <span className="flex flex-1 flex-col gap-2.5 p-2.5">
        <span className="h-1.5 w-1/2 rounded-full bg-current" />

        <span className="flex items-center justify-between">
          <span className={cn(line, 'w-1/2')} />
          <span className="h-2 w-3.5 rounded-full" style={{ background: accent }} />
        </span>

        <span className={cn(line, 'w-1/3')} />
      </span>
    </span>
  );
}

export function ThemePreview({ theme }: { theme: Theme }) {
  const palette = useSetting('app.palette');
  const accent = useSetting('app.accent') || ORANGE;

  const light = { ...LIGHT, accent };
  const dark = { ...DARK, accent };
  const colours = { auto: light, light, dark, custom: palette }[theme];

  return (
    <>
      <Backdrop />
      <MiniWindow colours={colours} />

      {theme === 'auto' && (
        <MiniWindow
          colours={dark}
          className="[clip-path:polygon(60%_0,100%_0,100%_100%,40%_100%)]"
        />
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
