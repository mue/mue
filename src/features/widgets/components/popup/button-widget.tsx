import { cn } from 'cn';
import type { ComponentProps, PointerEvent } from 'react';
import { useStore } from 'zustand';

import { Hint } from '@/components/ui/hint';
import { useSetting } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

import { KeyHint } from '@/features/keybinds/key-hint';
import type { KeybindAction } from '@/features/keybinds/settings';
import { Reveal } from '@/features/widgets/components/popup/reveal';

export function useGlassButton(zoom: number) {
  const plain = useSetting('app.widgetStyle') === 'legacy';

  return {
    className: cn('page-fade', plain ? 'glass-button-plain' : 'glass-button'),
    style: { fontSize: `${(zoom / 100) * 1.2}rem` },
  };
}

type Props = {
  label: string;
  zoom: number;
  hover: boolean;
  keybind?: KeybindAction;
} & ComponentProps<'button'>;

export function ButtonWidget({ label, zoom, hover, keybind, ...props }: Props) {
  const button = useGlassButton(zoom);
  const maximised = useStore(uiStore, (state) => state.maximised);

  const hint = keybind ? (
    <>
      {label}
      <KeyHint action={keybind} className="ps-2" />
    </>
  ) : (
    label
  );

  const leaveToPill = (event: PointerEvent) => {
    if (!maximised) {
      event.preventDefault();
    }
  };

  return (
    <Reveal hover={hover}>
      <Hint label={hint}>
        <button
          type="button"
          aria-label={label}
          className={cn('navbarButton', button.className)}
          style={button.style}
          onPointerMove={leaveToPill}
          {...props}
        />
      </Hint>
    </Reveal>
  );
}
