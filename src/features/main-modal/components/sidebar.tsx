import { glideStyles, popStyles, Trail, useGlide } from '@mue/ui/motion';
import { TabCount } from '@mue/ui/tabs';
import { cn } from 'cn';
import { useCallback } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';

import { carryLabels } from '@/features/main-modal/carry-labels';
import { SIDEBAR_GROUPS } from '@/features/main-modal/tab-config';
import { useWaitingUpdates } from '@/features/marketplace/hooks/use-waiting-updates';
import { useLibrary } from '@/features/marketplace/library';
import { postEvent } from '@/features/stats/api/stats';

export function Sidebar({ current }: { current: string }) {
  const t = useT();
  const glide = useGlide();
  const installed = useLibrary((library) => library.installed.length);

  const waiting = useWaitingUpdates();

  const slide = useCallback(
    (mark: HTMLElement | null) => {
      const settle = glide(mark);
      const stop = mark && carryLabels(mark);

      return () => {
        settle?.();
        stop?.();
      };
    },
    [glide],
  );

  const open = (name: string, path: string) => {
    if (name !== current) {
      postEvent('tab', `Opened ${name}`);
    }

    navigate(path, { replace: window.location.hash === `#${path}` });
  };

  return (
    <nav
      aria-label={t('app.tabs.settings')}
      className="modalSidebar relative isolate box-border flex h-full w-[200px] shrink-0 flex-col gap-6 overflow-x-hidden overflow-y-auto border-0 border-e border-solid border-border p-3 max-md:h-auto max-md:w-full max-md:flex-row max-md:justify-around max-md:gap-0 max-md:border-e-0 max-md:border-t max-md:px-2 max-md:py-1.5"
    >
      <Trail item="button" className="bg-secondary/60" />

      {SIDEBAR_GROUPS.map((items, index) => (
        <div
          key={items[0]!.name}
          className={cn(
            'flex shrink-0 flex-col gap-0.5 max-md:contents',
            index === SIDEBAR_GROUPS.length - 1 && 'mt-auto',
          )}
        >
          {items.map(({ name, path, label, icon: Icon }) => {
            const active = name === current;

            return (
              <button
                key={name}
                type="button"
                title={t(label)}
                aria-current={active ? 'page' : undefined}
                onClick={() => open(name, path)}
                className={cn(
                  'relative box-border flex h-9 before:absolute before:inset-x-0 before:-inset-y-px before:content-[""] w-full shrink-0 max-md:h-10 max-md:max-w-10 max-md:min-w-0 max-md:shrink max-md:justify-center max-md:px-0 cursor-pointer items-center gap-3 rounded-[8px] border-0 bg-transparent px-2.5 text-start text-[14px] font-medium transition-colors duration-150 [font-family:inherit] focus-visible:ring-2 focus-visible:ring-ring',
                  active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {active && (
                  <span
                    ref={slide}
                    data-glide
                    aria-hidden
                    className={cn(
                      glideStyles,
                      'inset-0 -z-1 rounded-[8px] bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_8%)] duration-450',
                    )}
                  />
                )}

                <Icon className={cn('shrink-0 text-[17px]', active && 'text-brand-ink')} />
                <span className="min-w-0 flex-1 truncate max-md:sr-only">{t(label)}</span>

                {name === 'library' && waiting > 0 && (
                  <span
                    role="img"
                    aria-label={t('marketplace.library.waiting.title', { count: waiting })}
                    className={cn(popStyles, 'size-2 shrink-0 rounded-full bg-brand')}
                  />
                )}

                {name === 'library' && installed > 0 && (
                  <span key={installed} aria-hidden className={cn(popStyles, 'max-md:hidden')}>
                    <TabCount>{installed}</TabCount>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
