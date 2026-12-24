import { Group } from '@/components/settings/group';
import { useT } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';

import { loadGoogleFont } from '@/features/settings/api/load';
import { SetupPreview } from '@/features/setups/components/setup-preview';
import { READY_NAMES, READY_SETUPS, type ReadyName } from '@/features/setups/ready';

const showInFont = (label: HTMLElement | null, family: string) => {
  if (label) {
    loadGoogleFont(family, `lookfont-${family}`);
    label.style.setProperty('font-family', `'${family}', 'Lexend Deca', sans-serif`, 'important');
  }
};

export function ReadyLooks() {
  const t = useT();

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
      <Group title={t('setups.ready.title')} description={t('setups.ready.description')} />

      <div className="-mx-2 grid grid-cols-4 gap-1 max-md:grid-cols-2">
        {READY_NAMES.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => open(id)}
            className="flex cursor-pointer flex-col gap-2 rounded-[10px] border-0 bg-transparent p-2 text-center text-[13px] font-medium text-foreground transition-colors duration-150 [font-family:inherit] hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span aria-hidden className="block">
              <SetupPreview setup={READY_SETUPS[id]} label="" className="rounded-[8px]" />
            </span>

            <span ref={(label) => showInFont(label, READY_SETUPS[id].look.widgetFont.family)}>
              {t(`setups.ready.options.${id}`)}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
