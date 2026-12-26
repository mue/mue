import type { Setup } from '@mue/widget-kit/setup';
import { CompassIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { Group } from '@/components/settings/group';
import { Button } from '@/components/ui/button';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';

import { readyLookId } from '@/features/marketplace/library';
import { PagePicture } from '@/features/setups/components/page-picture';
import { READY_NAMES, READY_SETUPS, type ReadyName } from '@/features/setups/ready';
import { InTurn } from '@/features/widgets/gallery/entries/in-turn';
import { lookFont, LookFonts } from '@/features/widgets/gallery/looks/look-fonts';

const grid = '-mx-2 grid grid-cols-4 gap-1 max-md:grid-cols-2';

const familyOf = (setup: Setup) => setup.look?.widgetFont?.family;

const FAMILIES = READY_NAMES.flatMap((id) => familyOf(READY_SETUPS[id]) ?? []);

const showInFont = (label: HTMLElement | null, family: string) => {
  label?.style.setProperty('font-family', lookFont(family), 'important');
};

type LookProps = { setup: Setup; name: string; onOpen: () => void };

function Look({ setup, name, onOpen }: LookProps) {
  const family = familyOf(setup);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-[10px] border-0 bg-transparent p-2 text-center text-[13px] font-medium text-foreground transition-colors duration-150 [font-family:inherit] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span aria-hidden className="block w-full">
        <InTurn placeholder={<span className="block aspect-[16/10] rounded-[8px] bg-muted" />}>
          <PagePicture setup={setup} label="" className="rounded-[8px]" />
        </InTurn>
      </span>

      <span className="w-full min-w-0">
        <span
          ref={(label) => (family ? showInFont(label, family) : undefined)}
          className="block truncate"
        >
          {name}
        </span>
      </span>
    </button>
  );
}

export function ReadyLooks() {
  const t = useT();
  const offline = useOffline();

  const open = (id: ReadyName) => {
    const name = t(`setups.ready.options.${id}`);
    const setup = { ...READY_SETUPS[id], name };

    setSetupDialog({
      kind: 'use',
      pack: { id: readyLookId(id), name, type: 'settings', author: 'Mue', sideload: true, setup },
      setup,
    });
  };

  return (
    <section className="flex flex-col gap-3">
      <Group
        title={t('setups.ready.title')}
        action={
          !offline && (
            <Button
              onClick={() => navigate('/discover/preset_settings')}
              icon={<CompassIcon />}
              label={t('setups.ready.browse')}
            />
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
    </section>
  );
}
