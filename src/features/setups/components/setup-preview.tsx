import { kindOf, withDefaults, type Setup } from '@mue/widget-kit/setup';
import { DEFAULT_SCREEN, sketchSetup, type Screen } from '@mue/widget-kit/sketch';
import { SetupSketch } from '@mue/widget-kit/sketch-view';
import { cn } from 'cn';
import type { CSSProperties } from 'react';

import { schema } from '@/lib/settings/schema';

import { Photo } from '@/features/background/components/photo';
import { pickLook } from '@/features/setups/api/look';

const DARK = { '--card': 'rgb(0 0 0 / 70%)', '--border': '#484848' };
const LIGHT = { '--card': 'rgb(255 255 255 / 75%)', '--border': '#e7e3e9' };

const GRADIENT = 'linear-gradient(135deg, #3b4a6b, #8a5a83)';

const CLOSE_UP = { height: 480, margin: 60 };

function screenFor(setup: Setup): Screen {
  if (kindOf(setup) !== 'widgets') {
    return DEFAULT_SCREEN;
  }

  const { boxes } = sketchSetup(setup);
  const tallest = Math.max(...boxes.map(({ height }) => height));
  const height = Math.max(CLOSE_UP.height, tallest + CLOSE_UP.margin * 2);

  return { width: height * 1.6, height };
}

type Props = {
  setup: Setup;
  look?: ReturnType<typeof pickLook>;
  label: string;
  className?: string;
};

const isDark = (theme: string) => {
  return theme === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : theme === 'dark';
};

export function SetupPreview({ setup, look, label, className }: Props) {
  const { theme, background } = look ?? withDefaults(pickLook(schema), setup.look);
  const { enabled, type, colour, blur, brightness, filter, filterAmount } = background;

  const photo = enabled && (type === 'photo_pack' || type === 'custom');
  const plain = !enabled ? '#2e2e2e' : type === 'colour' ? colour : GRADIENT;

  return (
    <div
      className={cn(
        'relative isolate overflow-hidden rounded-[12px] bg-[#2e2e2e] ring-1 ring-border',
        className,
      )}
      style={(isDark(theme) ? DARK : LIGHT) as CSSProperties}
    >
      {photo && <Photo filters={{ blur, brightness, filter, amount: filterAmount }} />}

      <SetupSketch
        setup={setup}
        screen={screenFor(setup)}
        label={label}
        background={photo ? 'transparent' : plain}
        style={{ position: 'relative', borderRadius: 0 }}
      />
    </div>
  );
}
