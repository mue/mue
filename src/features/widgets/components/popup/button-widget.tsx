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

type GlassButtonProps = {
  label: string;
  zoom: number;
  keybind?: KeybindAction;
} & ComponentProps<'button'>;

type Props = GlassButtonProps & { hover: boolean };

export function ButtonWidget({ hover, ...props }: Props) {
  return (
    <Reveal hover={hover}>
      <GlassButton {...props} />
    </Reveal>
  );
}

export function GlassButton({ label, zoom, keybind, ...props }: GlassButtonProps) {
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
  );
}
