import { kindOf, withDefaults, type Setup } from '@mue/widget-kit/setup';
import { DEFAULT_SCREEN, sketchSetup, type Screen } from '@mue/widget-kit/sketch';
import { SetupSketch } from '@mue/widget-kit/sketch-view';
import { cn } from 'cn';
import type { CSSProperties } from 'react';

import { schema } from '@/lib/settings/schema';

import { Photo } from '@/features/background/components/preview/photo';
import { ORANGE, shadeOf, themeColours } from '@/features/settings/api/theme/theme';
import { pickLook } from '@/features/setups/api/format/look';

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

type Look = Parameters<typeof themeColours>[0];

export const coloursOf = (look: Look) => {
  const colours: Record<string, string> = { '--brand': ORANGE, ...themeColours(look) };
  const card = shadeOf(look) === 'dark' ? DARK : LIGHT;

  return { ...card, ...colours, ...(colours['--glass'] && { '--card': colours['--glass'] }) };
};

type Background = ReturnType<typeof pickLook>['background'];

export function backdropOf(background: Background) {
  const { enabled, type, colour, blur, brightness, filter, filterAmount } = background;

  return {
    photo: enabled && (type === 'photo_pack' || type === 'custom'),
    plain: !enabled ? '#2e2e2e' : type === 'colour' ? colour : GRADIENT,
    filters: { blur, brightness, filter, amount: filterAmount },
  };
}

type Props = {
  setup: Setup;
  look?: ReturnType<typeof pickLook>;
  label: string;
  className?: string;
};

export function SetupPreview({ setup, look, label, className }: Props) {
  const { background, ...app } = look ?? withDefaults(pickLook(schema), setup.look);
  const { photo, plain, filters } = backdropOf(background);

  return (
    <div
      className={cn(
        'relative isolate overflow-hidden rounded-[12px] bg-[#2e2e2e] ring-1 ring-border',
        className,
      )}
      style={coloursOf(app) as CSSProperties}
    >
      {photo && <Photo filters={filters} />}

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
