import { cn } from 'cn';
import { UploadIcon } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { siDiscord, siGithub } from 'simple-icons';

import logo from '@/assets/icons/mue_about.png';
import { linkStyle, subtitleStyle, titleStyle } from '@/components/classes';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FileUpload } from '@/components/settings/controls/file-upload';
import { Segmented } from '@/components/settings/controls/segmented';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { Row, SwitchRow } from '@/components/settings/row';
import { BrandIcon } from '@/components/ui/brand-icon';
import { Button } from '@/components/ui/button';
import { DISCORD_SERVER, ORG_NAME, PRIVACY_URL } from '@/config/constants';
import { useLanguage, useT } from '@/lib/i18n';
import { requestNewBackground, requestNewQuote } from '@/lib/ui';

import { importSettings } from '@/features/settings/api/import';
import {
  allLanguages,
  isReadable,
  suggestedLanguages,
  translatedName,
} from '@/features/settings/api/languages';
import { applyLayout, LAYOUT_NAMES, type LayoutName } from '@/features/widgets/api/layouts';
import { LayoutSketch } from '@/features/widgets/gallery/layout-ideas';

const STEPS = ['intro', 'look'] as const;
const LAST = STEPS.length - 1;

const SUGGESTED = suggestedLanguages(navigator.languages);

const LANGUAGES = [...new Set([...SUGGESTED, ...allLanguages])];

const LINKS = [
  [`https://discord.gg/${DISCORD_SERVER}`, siDiscord, 'Discord'],
  [`https://github.com/${ORG_NAME}`, siGithub, 'GitHub'],
] as const;

function Intro({ onImport }: { onImport: (json: string) => void }) {
  const t = useT();
  const display = useLanguage();

  const name = t('welcome.intro.name_label');
  const language = t('settings.language.title');

  return (
    <>
      <Group>
        <Row title={name}>
          <Text
            name="greeting.name"
            label={name}
            placeholder={t('welcome.intro.name_placeholder')}
          />
        </Row>

        <Row title={language}>
          <Dropdown
            searchable
            name="app.language"
            label={language}
            items={LANGUAGES.map(({ code, native }) => ({
              value: code,
              text: native,
              note: isReadable(code, display) ? '' : translatedName(code, display),
              alsoCalled: translatedName(code, 'en'),
            }))}
          />
        </Row>

        <Row
          title={t('welcome.intro.import_title')}
          description={t('welcome.intro.import_description')}
        >
          <Button
            onClick={() => document.getElementById('welcome-import')?.click()}
            icon={<UploadIcon />}
            label={t('common.actions.import')}
          />
        </Row>

        <SwitchRow
          name="app.offlineMode"
          title={t('settings.advanced.offline_mode.title')}
          description={t('settings.advanced.offline_mode.description')}
          onChange={() => {
            requestNewBackground();
            requestNewQuote();
          }}
        />
      </Group>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {LINKS.map(([href, icon, label]) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(linkStyle, 'flex items-center gap-1.5')}
          >
            <BrandIcon icon={icon} />
            {label}
          </a>
        ))}

        <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className={linkStyle}>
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

  const theme = t('settings.appearance.theme.title');
  const style = t('settings.appearance.style.title');

  return (
    <>
      <div
        role="group"
        aria-label={t('widgets.settings.layouts.title')}
        className="grid grid-cols-5 gap-2 max-sm:grid-cols-3"
      >
        {LAYOUT_NAMES.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={layout === name}
            onClick={() => onLayout(name)}
            className="group flex cursor-pointer flex-col gap-2 rounded-[8px] border-0 bg-transparent p-0 text-center text-[12px] font-medium text-foreground ring-offset-4 ring-offset-background [font-family:inherit] focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className={cn(
                'block w-full rounded-[8px] ring-brand transition-shadow duration-150',
                layout === name ? 'ring-2' : 'group-hover:ring-2 group-hover:ring-input',
              )}
            >
              <LayoutSketch name={name} />
            </span>

            {t(`widgets.settings.layouts.options.${name}`)}
          </button>
        ))}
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

        <Row title={style}>
          <Segmented
            name="app.widgetStyle"
            label={style}
            options={(['new', 'legacy'] as const).map((value) => ({
              value,
              label: t(`settings.appearance.style.options.${value}`),
            }))}
          />
        </Row>
      </Group>
    </>
  );
}

type Props = { modalClose: () => void; modalSkip: () => void };

function Welcome({ modalClose, modalSkip }: Props) {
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
      className="welcome box-border flex max-h-[calc(100dvh-32px)] w-[460px] max-w-[calc(100vw-32px)] flex-col gap-5 overflow-y-auto p-6"
    >
      <div className="flex items-center gap-3" aria-live="polite">
        <img src={logo} alt="" className="size-10 shrink-0" draggable={false} />

        <div className="min-w-0">
          <h1 className={cn(titleStyle, 'm-0')}>{t(`welcome.${name}.title`)}</h1>
          <p className={cn(subtitleStyle, 'm-0')}>{t(`welcome.${name}.description`)}</p>
        </div>
      </div>

      {name === 'intro' && <Intro onImport={importFile} />}
      {name === 'look' && <Look layout={layout} onLayout={chooseLayout} />}

      <div className="flex items-center justify-between gap-2">
        {step === 0 ? (
          <Button onClick={modalSkip} label={t('welcome.buttons.preview')} />
        ) : (
          <Button onClick={() => setStep(step - 1)} label={t('welcome.buttons.back')} />
        )}

        <div aria-hidden className="flex gap-1.5">
          {STEPS.map((item, index) => (
            <span
              key={item}
              className={cn('size-1.5 rounded-full', index === step ? 'bg-brand' : 'bg-input')}
            />
          ))}
        </div>

        <Button
          type="primary"
          onClick={next}
          label={t(step === LAST ? 'welcome.buttons.finish' : 'welcome.buttons.continue')}
        />
      </div>
    </form>
  );
}

export default Welcome;
