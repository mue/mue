import { IconButton } from '@mue/ui/button';
import { cn } from 'cn';
import { ArrowLeftIcon } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { subtitleStyle, titleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { setAppState, type TourKind } from '@/lib/app-state';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { countDialog } from '@/lib/ui';

import { comboText } from '@/features/keybinds/keys';
import { SCREEN_MARGIN, type Rect } from '@/features/widgets/api/geometry/anchors';
import { panelTop, placePanel } from '@/features/widgets/api/geometry/panel';
import { useShownWidgets } from '@/features/widgets/api/items/use-items';
import { screenSize, useWidgetRects } from '@/features/widgets/editor/measure';
import { isButton } from '@/features/widgets/registry/registry';

const STEPS = {
  new: ['widget', 'page', 'photo', 'settings'],
  upgrade: ['upgrade', 'buttons', 'widget', 'page'],
} as const;

type Step = (typeof STEPS)[TourKind][number];

const WIDTH = 320;
const HALO = 8;
const CLOSE_DURATION = 250;

const fadeAway = 'animate-out! fade-out! fill-mode-forwards! duration-250!';

const around = ({ x, y, width, height }: Rect): Rect => ({
  x: x - HALO,
  y: y - HALO,
  width: width + HALO * 2,
  height: height + HALO * 2,
});

function surrounding(rects: Rect[]): Rect | null {
  if (!rects.length) {
    return null;
  }

  const x = Math.min(...rects.map((rect) => rect.x));
  const y = Math.min(...rects.map((rect) => rect.y));

  return around({
    x,
    y,
    width: Math.max(...rects.map((rect) => rect.x + rect.width)) - x,
    height: Math.max(...rects.map((rect) => rect.y + rect.height)) - y,
  });
}

function useTargets(): Partial<Record<Step, string[]>> {
  const shown = useShownWidgets();

  const widget =
    shown.find(({ type }) => type === 'time') ??
    shown.find(({ type }) => !isButton(type) && type !== 'group');

  const settings = shown.find(({ type }) => type === 'settingsButton');

  const buttons = shown.filter(({ type, position }) => {
    return isButton(type) && position?.anchor === settings?.position?.anchor;
  });

  return {
    widget: widget ? [widget.id] : [],
    photo: ['photo'],
    settings: settings ? [settings.id] : [],
    buttons: buttons.map(({ id }) => id),
  };
}

function boxPosition(target: Rect | null, height: number) {
  const screen = screenSize();
  const width = Math.min(WIDTH, screen.width - SCREEN_MARGIN * 2);

  if (!target) {
    return { width, left: (screen.width - width) / 2, top: (screen.height - height) / 2 };
  }

  const area = {
    x: SCREEN_MARGIN,
    y: SCREEN_MARGIN,
    width: screen.width - SCREEN_MARGIN * 2,
    height: screen.height - SCREEN_MARGIN * 2,
  };

  const spot = placePanel(target, { width, height }, area);

  return { width, left: spot.x, top: panelTop(spot, height, area) };
}

export function Tour({ kind }: { kind: TourKind }) {
  const t = useT();
  const targets = useTargets();
  const keybinds = useSetting('keybinds.enabled');
  const help = useSetting('keybinds.help');
  const rects = useWidgetRects(Object.values(targets).flat());

  const box = useRef<HTMLDivElement>(null);

  const [index, setIndex] = useState(0);
  const [height, setHeight] = useState(0);
  const [closing, setClosing] = useState(false);

  const visible = (name: Step) => {
    return (targets[name] ?? []).flatMap((id) => {
      const rect = rects[id];

      return rect && !rect.empty ? [rect] : [];
    });
  };

  const steps = STEPS[kind].filter((name) => !targets[name] || visible(name).length > 0);

  const step = steps[index] ?? 'page';
  const last = index >= steps.length - 1;
  const shortcut = keybinds ? comboText(help) : '';

  const target = surrounding(visible(step));

  useEffect(() => countDialog(), []);

  useLayoutEffect(() => setHeight(box.current?.offsetHeight ?? 0), [step, t]);

  const close = () => {
    setClosing(true);
    setTimeout(() => setAppState({ tour: null }), CLOSE_DURATION);
  };

  return (
    <Dialog.Root open onOpenChange={close}>
      <Dialog.Portal>
        <div
          aria-hidden
          className={cn(
            'pointer-events-none fixed z-100 rounded-[14px] shadow-[0_0_0_200vmax_rgb(0_0_0/55%)] transition-[left,top,width,height] duration-300 ease-out animate-in fade-in motion-reduce:transition-none',
            target && 'ring-2 ring-white/80',
            closing && fadeAway,
          )}
          style={
            target
              ? { left: target.x, top: target.y, width: target.width, height: target.height }
              : { left: '50%', top: '50%', width: 0, height: 0 }
          }
        />

        <Dialog.Content
          ref={box}
          data-tour
          onInteractOutside={(event) => event.preventDefault()}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            box.current?.querySelector<HTMLElement>('[data-next] button')?.focus();
          }}
          style={boxPosition(target, height)}
          className={cn(
            'fixed z-101 box-border flex flex-col gap-4 rounded-[12px] bg-background p-4 text-start text-foreground shadow-[0_24px_60px_-20px_rgb(0_0_0/60%)] ring-1 ring-border outline-none select-none transition-[left,top] duration-300 ease-out animate-in fade-in motion-reduce:transition-none',
            closing && fadeAway,
          )}
        >
          <div aria-live="polite">
            <Dialog.Title className={cn(titleStyle, 'm-0 text-[16px]!')}>
              {t(`welcome.tour.${step}.title`)}
            </Dialog.Title>

            <Dialog.Description className={cn(subtitleStyle, 'm-0 mt-1 text-pretty')}>
              {t(`welcome.tour.${step}.description`)}
              {last && shortcut && ` ${t('welcome.tour.shortcuts', { key: shortcut })}`}
            </Dialog.Description>
          </div>

          <div className="flex items-center gap-2">
            {index > 0 && (
              <IconButton
                variant="ghost"
                size="sm"
                label={t('common.navigation.back')}
                onClick={() => setIndex(index - 1)}
                className="-ms-2 rtl:-scale-x-100"
              >
                <ArrowLeftIcon />
              </IconButton>
            )}

            <span className="flex-1 text-[13px] text-muted-foreground tabular-nums">
              {t('welcome.tour.progress', { step: index + 1, total: steps.length })}
            </span>

            {!last && <Button onClick={close} label={t('welcome.buttons.skip')} />}

            <span data-next className="flex">
              <Button
                type="primary"
                onClick={() => (last ? close() : setIndex(index + 1))}
                label={t(last ? 'welcome.buttons.done' : 'welcome.buttons.next')}
              />
            </span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
