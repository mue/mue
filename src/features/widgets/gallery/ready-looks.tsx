import { Skeleton } from '@mue/ui/skeleton';
import { readSetup, type Setup } from '@mue/widget-kit/setup';
import { useState } from 'react';

import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';
import { times } from '@/utils/times';

import { LoadFailed } from '@/features/marketplace/components/load-failed';
import { useShelf } from '@/features/marketplace/hooks/use-shelf';
import { packId, packName } from '@/features/marketplace/library';
import { SetupPreview } from '@/features/setups/components/setup-preview';
import { READY_NAMES, READY_SETUPS, type ReadyName } from '@/features/setups/ready';
import { lookFont, LookFonts } from '@/features/widgets/gallery/look-fonts';

const PLACEHOLDERS = 4;

const grid = '-mx-2 grid grid-cols-4 gap-1 max-md:grid-cols-2';

const familyOf = (setup: Setup) => setup.look?.widgetFont?.family;

const FAMILIES = READY_NAMES.flatMap((id) => familyOf(READY_SETUPS[id]) ?? []);

const showInFont = (label: HTMLElement | null, family: string) => {
  label?.style.setProperty('font-family', lookFont(family), 'important');
};

type LookProps = { setup: Setup; name: string; author?: string; onOpen: () => void };

function Look({ setup, name, author, onOpen }: LookProps) {
  const t = useT();
  const family = familyOf(setup);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-[10px] border-0 bg-transparent p-2 text-center text-[13px] font-medium text-foreground transition-colors duration-150 [font-family:inherit] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span aria-hidden className="block w-full">
        <SetupPreview setup={setup} label="" className="rounded-[8px]" />
      </span>

      <span className="w-full min-w-0">
        <span
          ref={(label) => (family && !author ? showInFont(label, family) : undefined)}
          className="block truncate"
        >
          {name}
        </span>

        {author && (
          <span className="block truncate text-[12px] font-normal text-muted-foreground">
            {t('marketplace.by', { author })}
          </span>
        )}
      </span>
    </button>
  );
}

function ShelfLooks() {
  const t = useT();
  const { entries, loading, failed, retry } = useShelf('setups');

  return (
    <>
      <Group title={t('marketplace.shelf.title')} />

      {failed ? (
        <LoadFailed title={t('marketplace.shelf.looks_failed')} onRetry={retry} />
      ) : (
        <div className={grid} aria-busy={loading}>
          {loading &&
            times(PLACEHOLDERS).map((index) => (
              <div key={index} aria-hidden className="flex flex-col items-center gap-2 p-2">
                <Skeleton className="aspect-[16/10] w-full" />
                <Skeleton className="h-3.5 w-1/2" />
              </div>
            ))}

          {entries.map(({ item }) => (
            <Look
              key={packId(item)}
              setup={readSetup(item.setup).setup}
              name={packName(item)}
              author={item.author}
              onOpen={() => setSetupDialog({ kind: 'use', pack: item })}
            />
          ))}
        </div>
      )}
    </>
  );
}

export function ReadyLooks() {
  const t = useT();
  const offline = useOffline();
  const [more, setMore] = useState(false);

  const open = (id: ReadyName) => {
    const name = t(`setups.ready.options.${id}`);
    const setup = { ...READY_SETUPS[id], name };

    setSetupDialog({
      kind: 'use',
      pack: { id: `mue-look-${id}`, name, type: 'settings', author: 'Mue', sideload: true, setup },
      setup,
    });
  };

  return (
    <section className="flex flex-col gap-3">
      <Group
        title={t('setups.ready.title')}
        description={t('setups.ready.description')}
        action={
          !more &&
          !offline && (
            <Button onClick={() => setMore(true)} label={t('marketplace.shelf.more_looks')} />
          )
        }
      />

      <LookFonts
        families={FAMILIES}
        names={READY_NAMES.map((id) => t(`setups.ready.options.${id}`))}
      />

      <div className={grid}>
        {READY_NAMES.map((id) => (
          <Look
            key={id}
            setup={READY_SETUPS[id]}
            name={t(`setups.ready.options.${id}`)}
            onOpen={() => open(id)}
          />
        ))}
      </div>

      {more && <ShelfLooks />}
    </section>
  );
}
