import { cn } from 'cn';
import type { ComponentProps } from 'react';

import { Hint } from '@/components/ui/hint';
import { useSetting } from '@/lib/settings';

import { KeyHint } from '@/features/keybinds/key-hint';
import type { KeybindAction } from '@/features/keybinds/settings';
import { Reveal } from '@/features/widgets/components/reveal';
import { usePillRoom } from '@/features/widgets/components/use-pill-room';

export function useGlassButton(zoom: number) {
  const plain = useSetting('app.widgetStyle') === 'legacy';

  return {
    className: plain ? 'glass-button-plain' : 'glass-button',
    style: { fontSize: `${(zoom / 100) * 1.2}rem` },
  };
}

export const buttonIcon =
  'topicons transition-[rotate,scale] duration-500 ease-out-expo motion-reduce:transition-none';

type Props = {
  label: string;
  zoom: number;
  hover: boolean;
  keybind?: KeybindAction;
} & ComponentProps<'button'>;

export function ButtonWidget({ label, zoom, hover, keybind, ...props }: Props) {
  const button = useGlassButton(zoom);
  const { room, measure } = usePillRoom();

  const hint = keybind ? (
    <>
      {label}
      <KeyHint action={keybind} className="ps-2" />
    </>
  ) : (
    label
  );

  return (
    <Reveal hover={hover}>
      <Hint label={hint}>
        <div
          onPointerEnter={(event) => measure(event.currentTarget.querySelector('button'))}
          className={cn(
            'pointer-events-none',
            room.above ? '-mt-[30px] pt-[30px]' : '-mb-[30px] pb-[30px]',
          )}
        >
          <button
            type="button"
            aria-label={label}
            className={cn('navbarButton group/button pointer-events-auto', button.className)}
            style={button.style}
            {...props}
          />
        </div>
      </Hint>
    </Reveal>
  );
}
