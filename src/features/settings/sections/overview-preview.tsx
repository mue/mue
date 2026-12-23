import { UserIcon } from 'lucide-react';
import { Suspense, lazy } from 'react';
import { siDiscord, siGithubsponsors, siX } from 'simple-icons';

import { subtitleStyle } from '@/components/classes';
import { BrandIcon } from '@/components/ui/brand-icon';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import '@/features/time/components/analog-clock.css';

const Analog = lazy(() => import('react-clock'));

const clock = 'clock-container leading-none font-bold select-none';

function Clock() {
  const type = useSetting('time.type');

  if (type === 'analogue') {
    return (
      <Suspense fallback={null}>
        <div className="glass p-4">
          <Analog
            className="analogclock clock-container mx-auto cursor-[initial] select-none"
            value="2022-10-07T17:00:00+00:00"
            size={50}
          />
        </div>
      </Suspense>
    );
  }

  if (type === 'verticalClock') {
    return (
      <span className="vertical-clock clock-container text-[30px] leading-none select-none">
        <div className="hour">10</div>
        <div className="minute">23</div>
      </span>
    );
  }

  return (
    <span className={`vertical-clock ${clock} text-[30px]`}>
      {type === 'percentageComplete' ? '68%' : '10:24'}
    </span>
  );
}

function QuickLinks() {
  return (
    <div className="flex gap-[5px]">
      {[siDiscord, siX, siGithubsponsors].map((icon, index) => (
        <div
          key={index}
          className="mt-2.5 grid size-5 place-items-center rounded-full bg-modal-active p-[3px]"
        >
          <BrandIcon icon={icon} />
        </div>
      ))}
    </div>
  );
}

function Quote() {
  const t = useT();

  return (
    <div className="mt-[5px] flex flex-col items-center gap-[5px]">
      <span className={subtitleStyle}>&ldquo;{t('settings.order.preview.quote')}&rdquo;</span>

      <div className="flex items-center gap-[25px] rounded-[12px] bg-modal-active py-0 ps-[5px] pe-5 text-[smaller]">
        <div className="flex">
          <UserIcon className="rounded-[12px] bg-modal p-2.5" />
        </div>

        <div className="flex flex-col p-[5px]">
          <span className="font-semibold text-glass-foreground text-[length:medium]">
            {t('settings.order.preview.author')}
          </span>

          <span className="text-glass-muted text-[smaller]">
            {t('settings.order.preview.occupation')}
          </span>
        </div>
      </div>
    </div>
  );
}

export function WidgetPreview({ id }: { id: string }) {
  const t = useT();

  switch (id) {
    case 'greeting':
      return <span className="text-[1.6em] font-bold">{t('greeting.widget.morning')}</span>;
    case 'time':
      return <Clock />;
    case 'quicklinks':
      return <QuickLinks />;
    case 'quote':
      return <Quote />;
    case 'date':
      return (
        <span className="font-bold capitalize select-none">{t('settings.order.preview.date')}</span>
      );
    case 'message':
      return <h2 className="m-0 text-[1rem] font-bold">{t('message.settings.title')}</h2>;
    default:
      return null;
  }
}
