import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { PipetteIcon } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useStore } from 'zustand';

import { field } from '@/components/classes';
import {
  clamp,
  hexToHsv,
  hsvToHex,
  parseColour,
  type Hsv,
} from '@/components/settings/controls/colour/colour-math';
import { rememberColour, SUGGESTED } from '@/components/settings/controls/colour/recent-colours';
import { dragHandlers } from '@/components/settings/controls/colour/use-drag';
import { Hint } from '@/components/ui/hint';
import { appState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';

type EyeDropper = { open: () => Promise<{ sRGBHex: string }> };

const eyeDropper = (window as unknown as { EyeDropper?: new () => EyeDropper }).EyeDropper;

const MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

const knob =
  'pointer-events-none absolute box-border size-4 -translate-1/2 rounded-full border-2 border-solid border-white shadow-[0_0_0_1px_rgb(0_0_0/35%),0_1px_4px_rgb(0_0_0/40%)]';

type Props = { value: string; label: string; onChange: (colour: string) => void };

export function ColourPanel({ value, label, onChange }: Props) {
  const t = useT();
  const recent = useStore(appState, (state) => state.recentColours);

  const [picked, setPicked] = useState<Hsv>(() => hexToHsv(value));
  const [draft, setDraft] = useState<string | null>(null);
  const changed = useRef<string | null>(null);

  const colour = hsvToHex(picked) === value ? picked : hexToHsv(value);
  const pure = hsvToHex({ hue: colour.hue, saturation: 100, value: 100 });

  useEffect(() => () => void (changed.current && rememberColour(changed.current)), []);

  const choose = (next: string) => {
    changed.current = next;
    onChange(next);
  };

  const pick = (changes: Partial<Hsv>) => {
    const next = { ...colour, ...changes };

    setPicked(next);
    choose(hsvToHex(next));
  };

  const nudge = (event: KeyboardEvent) => {
    const move = MOVES[event.key];

    if (!move) {
      return;
    }

    const step = event.shiftKey ? 10 : 1;

    event.preventDefault();

    pick({
      saturation: clamp(colour.saturation + move[0] * step),
      value: clamp(colour.value + move[1] * step),
    });
  };

  const type = (text: string) => {
    const typed = parseColour(text);

    setDraft(text);

    if (typed) {
      choose(typed);
    }
  };

  const drop = async () => {
    try {
      const { sRGBHex } = await new eyeDropper!().open();
      const dropped = parseColour(sRGBHex);

      if (dropped) {
        choose(dropped);
      }
    } catch {
      return;
    }
  };

  const shade = {
    saturation: Math.round(colour.saturation),
    brightness: Math.round(colour.value),
  };

  return (
    <div className="@container w-full">
      <div className="flex flex-col gap-3 @min-[420px]:flex-row @min-[420px]:gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div
            role="slider"
            tabIndex={0}
            aria-label={t('settings.controls.colour.shade', { label })}
            aria-valuenow={shade.brightness}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={t('settings.controls.colour.shade_value', shade)}
            onKeyDown={nudge}
            {...dragHandlers({
              onMove: ({ x, y }) =>
                pick({ saturation: clamp(x * 100), value: clamp(100 - y * 100) }),
            })}
            className="relative h-36 cursor-crosshair touch-none rounded-[10px] ring-1 ring-border focus-visible:ring-2 focus-visible:ring-ring"
            style={{
              background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pure})`,
            }}
          >
            <span
              className={knob}
              style={{
                left: `${colour.saturation}%`,
                top: `${100 - colour.value}%`,
                backgroundColor: value,
              }}
            />
          </div>

          <input
            type="range"
            min={0}
            max={359}
            value={Math.round(colour.hue)}
            aria-label={t('settings.controls.colour.hue', { label })}
            onChange={(event) => {
              const hue = Number(event.target.value);

              pick(
                colour.saturation && colour.value
                  ? { hue }
                  : { hue, saturation: colour.saturation || 100, value: colour.value || 100 },
              );
            }}
            style={{ color: pure }}
            className="hue-range w-full"
          />
        </div>

        <div className="flex shrink-0 flex-col gap-3 @min-[420px]:w-[184px]">
          <div className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              spellCheck={false}
              aria-label={t('settings.controls.colour.code', { label })}
              value={draft ?? value.toUpperCase()}
              onFocus={(event) => event.target.select()}
              onChange={(event) => type(event.target.value)}
              onBlur={() => setDraft(null)}
              onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
              className={cn(field, 'w-0 flex-1 tabular-nums')}
            />

            {eyeDropper && (
              <IconButton label={t('settings.controls.colour.eyedropper')} onClick={drop}>
                <PipetteIcon />
              </IconButton>
            )}
          </div>

          <div
            role="group"
            aria-label={t('settings.controls.colour.suggested')}
            className="grid grid-cols-[repeat(auto-fill,24px)] gap-2"
          >
            {[...SUGGESTED, ...recent].map((suggestion) => (
              <Hint key={suggestion} label={suggestion.toUpperCase()}>
                <button
                  type="button"
                  aria-label={suggestion.toUpperCase()}
                  aria-pressed={suggestion === value}
                  onClick={() => choose(suggestion)}
                  style={{ backgroundColor: suggestion }}
                  className={cn(
                    'size-6 cursor-pointer rounded-full border-0 p-0 ring-offset-2 ring-offset-card focus-visible:ring-2 focus-visible:ring-ring',
                    suggestion === value ? 'ring-2 ring-foreground' : 'ring-1 ring-foreground/25',
                  )}
                />
              </Hint>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
