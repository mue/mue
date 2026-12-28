import { Field } from '@mue/ui/field';
import { cn } from 'cn';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import logo from '@/assets/icons/mue_about.png';
import { linkStyle } from '@/components/classes';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FileUpload } from '@/components/settings/controls/file-upload';
import { Segmented } from '@/components/settings/controls/segmented';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { Row, SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { LINKS } from '@/config/constants';
import { useLanguage, useT } from '@/lib/i18n';
import { setSetting } from '@/lib/settings';
import { canSync, hasRemoteSettings } from '@/lib/settings/sync/remote-settings';

import { importSettings } from '@/features/settings/api/files/import';
import {
  allLanguages,
  isReadable,
  suggestedLanguages,
  translatedName,
} from '@/features/settings/api/languages';
import { applyLayout, LAYOUT_NAMES, type LayoutName } from '@/features/widgets/api/layouts';
import { LayoutPicture } from '@/features/widgets/gallery/looks/layout-ideas';

const STEPS = canSync ? (['intro', 'look', 'sync'] as const) : (['intro', 'look'] as const);
const LAST = STEPS.length - 1;

const SUGGESTED = suggestedLanguages(navigator.languages);

const LANGUAGES = [...new Set([...SUGGESTED, ...allLanguages])];

function Intro({ onImport }: { onImport: (json: string) => void }) {
  const t = useT();
  const display = useLanguage();

  const name = t('welcome.intro.name_label');
  const language = t('settings.language.title');
  const theme = t('settings.appearance.theme.title');

  return (
    <>
      <div className="flex flex-col gap-4">
        <Field label={name}>
          <Text name="greeting.name" label={name} fullWidth />
        </Field>

        <Field label={language}>
          <Dropdown
            searchable
            fullWidth
            name="app.language"
            label={language}
            items={LANGUAGES.map(({ code, native }) => ({
              value: code,
              text: native,
              note: isReadable(code, display) ? '' : translatedName(code, display),
              alsoCalled: translatedName(code, 'en'),
            }))}
          />
        </Field>
      </div>

      <Group>
        <Row title={theme}>
          <Segmented
            name="app.theme"
            label={theme}
            options={(['auto', 'light', 'dark'] as const).map((value) => ({
              value,
              label: t(`settings.appearance.theme.options.${value}`),
            }))}
          />
        </Row>
      </Group>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[14px]">
        <button
          type="button"
          onClick={() => document.getElementById('welcome-import')?.click()}
          className={cn(
            linkStyle,
            'cursor-pointer border-0 bg-transparent p-0 [font-family:inherit]',
          )}
        >
          {t('welcome.intro.import')}
        </button>

        <a href={LINKS.privacy} target="_blank" rel="noopener noreferrer" className={linkStyle}>
          {t('welcome.privacy.policy_link')}
        </a>
      </div>

      <FileUpload id="welcome-import" accept="application/json" onLoad={onImport} />
    </>
  );
}

type LookProps = { layout: LayoutName | null; onLayout: (name: LayoutName) => void };

function Look({ layout, onLayout }: LookProps) {
  const t = useT();

  return (
    <div
      role="group"
      aria-label={t('widgets.settings.layouts.title')}
      className="flex flex-wrap justify-center gap-x-4 gap-y-5"
    >
      {LAYOUT_NAMES.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={layout === name}
          onClick={() => onLayout(name)}
          className="group flex w-[calc((100%-2rem)/3)] cursor-pointer flex-col gap-2 rounded-[8px] border-0 bg-transparent p-0 text-center text-[13px] font-medium text-foreground ring-offset-4 ring-offset-background [font-family:inherit] focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            className={cn(
              'block w-full rounded-[8px] ring-brand transition-shadow duration-150',
              layout === name ? 'ring-2' : 'group-hover:ring-2 group-hover:ring-input',
            )}
          >
            <LayoutPicture name={name} />
          </span>

          {t(`widgets.settings.layouts.options.${name}`)}
        </button>
      ))}
    </div>
  );
}

function Sync() {
  const t = useT();

  const [found, setFound] = useState(false);

  useEffect(() => {
    setSetting('app.sync', true);

    void hasRemoteSettings().then(setFound);
  }, []);

  return (
    <>
      <p className="m-0 text-[14px] leading-[1.5] text-muted-foreground">
        {t('welcome.sync.description')}
      </p>

      <Group>
        <SwitchRow name="app.sync" title={t('settings.advanced.sync.title')} />
      </Group>

      {found && (
        <p role="status" className="m-0 text-[13px] leading-[1.5] text-muted-foreground">
          {t('welcome.sync.found')}
        </p>
      )}
    </>
  );
}

type Props = { modalClose: () => void };

function Welcome({ modalClose }: Props) {
  const t = useT();

  const form = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [layout, setLayout] = useState<LayoutName | null>('default');

  const name = STEPS[step] ?? 'intro';

  useLayoutEffect(() => {
    form.current?.scrollTo(0, 0);
  }, [step]);

  const next = () => (step === LAST ? modalClose() : setStep(step + 1));

  const importFile = (json: string) => {
    if (importSettings(json, true)) {
      setLayout(null);
      setStep(LAST);
    }
  };

  const chooseLayout = (chosen: LayoutName) => {
    applyLayout(chosen);
    setLayout(chosen);
  };

  return (
    <form
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        next();
      }}
      className="welcome box-border flex h-[490px] max-h-[calc(100dvh-32px)] w-[500px] max-w-[calc(100vw-32px)] flex-col gap-7 overflow-y-auto p-8 max-sm:p-5"
    >
      <div className="flex items-center gap-3.5" aria-live="polite">
        <img src={logo} alt="" className="size-11 shrink-0" draggable={false} />

        <h1 className="m-0 text-[24px] leading-tight font-bold tracking-[-0.02em]">
          {t(`welcome.${name}.title`)}
        </h1>
      </div>

      {name === 'intro' && <Intro onImport={importFile} />}
      {name === 'look' && <Look layout={layout} onLayout={chooseLayout} />}
      {name === 'sync' && <Sync />}

      <div className="mt-auto grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2">
        <span className={cn('flex', step === 0 && 'invisible')}>
          <Button onClick={() => setStep(step - 1)} label={t('welcome.buttons.back')} />
        </span>

        <div aria-hidden className="flex gap-1.5">
          {STEPS.map((item, index) => (
            <span
              key={item}
              className={cn('size-1.5 rounded-full', index === step ? 'bg-brand' : 'bg-input')}
            />
          ))}
        </div>

        <span className="flex justify-end">
          <Button
            type="primary"
            onClick={next}
            label={t(step === LAST ? 'welcome.buttons.finish' : 'welcome.buttons.continue')}
          />
        </span>
      </div>
    </form>
  );
}

export default Welcome;
