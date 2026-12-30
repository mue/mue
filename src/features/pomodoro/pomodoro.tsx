import { cn } from 'cn';
import { PauseIcon, PlayIcon, RotateCcwIcon, SkipForwardIcon } from 'lucide-react';

import { GlassAction } from '@/components/ui/glass-action';
import { SteadyDigits } from '@/components/ui/steady-digits';
import { useT } from '@/lib/i18n';
import { useZoom } from '@/lib/settings';

import { clockText } from '@/features/pomodoro/timer';
import { usePomodoro } from '@/features/pomodoro/use-pomodoro';
import { WidgetCard } from '@/features/widgets/components/card/widget-card';

export function Pomodoro({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const zoom = useZoom('pomodoro.zoom');
  const { phase, done, rounds, running, left, toggle, skip, restart } = usePomodoro(preview);

  return (
    <WidgetCard
      type="pomodoro"
      zoom={zoom}
      subtitle={t(`pomodoro.widget.phases.${phase}`)}
      className="pomodoro"
    >
      <div className="flex items-center gap-1 px-4 pt-1 pb-3">
        <span
          role="timer"
          data-part="time"
          className="me-auto cursor-default text-[44px] leading-none font-semibold select-none"
        >
          <SteadyDigits text={clockText(left)} />
        </span>

        <GlassAction label={t('pomodoro.widget.restart')} onClick={restart}>
          <RotateCcwIcon />
        </GlassAction>

        <GlassAction label={t('pomodoro.widget.skip')} onClick={skip}>
          <SkipForwardIcon />
        </GlassAction>

        <GlassAction
          label={t(running ? 'pomodoro.widget.pause' : 'pomodoro.widget.start')}
          onClick={toggle}
          className="size-10 bg-glass-foreground/10 text-[18px] text-glass-foreground hover:bg-glass-foreground/20"
        >
          {running ? <PauseIcon /> : <PlayIcon />}
        </GlassAction>
      </div>

      <div
        role="img"
        aria-label={t('pomodoro.widget.rounds', { done, total: rounds })}
        className="flex gap-1.5 px-4 pb-4"
      >
        {Array.from({ length: rounds }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-1 flex-1 rounded-full',
              index < done ? 'bg-glass-foreground' : 'bg-glass-foreground/20',
            )}
          />
        ))}
      </div>
    </WidgetCard>
  );
}
