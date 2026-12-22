import { MdCloudUpload } from 'react-icons/md';
import { FileUpload } from 'components/Form/Settings';
import { useT } from 'contexts';
import defaults from 'utils/data/default_settings.json';
import { importSettings } from 'utils/settings';
import { Step } from '../Step';

export type ImportedSetting = { name: string; value: unknown };

const hidden = ['language', 'theme', 'firstRun', 'showWelcome', 'showReminder'];

type Props = { onImport: (settings: ImportedSetting[]) => void };

export function ImportSettings({ onImport }: Props) {
  const t = useT();

  const load = (file: string) => {
    importSettings(file, true);
    const data: Record<string, unknown> = JSON.parse(file);
    onImport(
      Object.entries(data)
        .filter(([name, value]) => {
          if (hidden.includes(name)) return false;
          const fallback = (defaults as { name: string; value: unknown }[]).find(
            (setting) => setting.name === name,
          );
          return !fallback || value !== String(fallback.value);
        })
        .map(([name, value]) => ({ name, value })),
    );
  };

  return (
    <Step
      title={t('modals.welcome.sections.settings.title')}
      subtitle={t('modals.welcome.sections.settings.description')}
    >
      <button
        type="button"
        onClick={() => document.getElementById('file-input')?.click()}
        className="flex size-full cursor-pointer flex-col items-center rounded-[20px] border-3 border-solid border-modal-active bg-modal p-[50px] text-glass-foreground outline-none transition-all duration-300 hover:bg-modal-active [&_span]:text-[2em] [&_svg]:text-[4em]"
      >
        <MdCloudUpload />
        <span>{t('modals.main.settings.buttons.import')}</span>
      </button>
      <FileUpload
        id="file-input"
        accept="application/json"
        type="settings"
        loadFunction={(file: string) => load(file)}
      />
      <span className="title">{t('modals.welcome.tip')}</span>
      <span className="subtitle">{t('modals.welcome.sections.settings.tip')}</span>
    </Step>
  );
}
