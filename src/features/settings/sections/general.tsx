import { DownloadIcon, RotateCcwIcon, Share2Icon, UploadIcon } from 'lucide-react';
import { useState } from 'react';
import { useStore } from 'zustand';

import { ExportModal } from '@/components/modals/export-modal';
import { ResetModal } from '@/components/modals/reset-modal';
import { CssEditor } from '@/components/settings/controls/css-editor';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FileUpload } from '@/components/settings/controls/file-upload';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row, SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useLanguage, useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { isExtension } from '@/lib/storage/backend';
import { requestNewBackground, requestNewQuote, setSetupDialog, uiStore } from '@/lib/ui';

import { exportSettings, uploadedImages, type Uploaded } from '@/features/settings/api/export';
import { importSettings } from '@/features/settings/api/import';
import { allLanguages } from '@/features/settings/api/languages';
import { SyncRows } from '@/features/settings/sections/sync-rows';
import { TabIconRow } from '@/features/settings/sections/tab-icon-row';
import type { SectionProps } from '@/features/settings/settings';
import timezones from '@/features/time/timezones.json';
import { PARTS } from '@/features/widgets/parts';

function DataGroup() {
  const t = useT();
  const preview = useStore(uiStore, (state) => state.welcome === 'preview');

  const [resetting, setResetting] = useState(false);
  const [uploaded, setUploaded] = useState<Uploaded | null>(null);

  const save = async () => {
    const images = await uploadedImages();

    if (images.count) {
      setUploaded(images);
    } else {
      await exportSettings();
    }
  };

  return (
    <>
      <Group
        title={t('settings.advanced.data.title')}
        description={preview && t('settings.advanced.preview_data_disabled.description')}
      >
        {isExtension && <SyncRows />}

        <Row
          title={t('settings.advanced.data.backup.title')}
          description={t('settings.advanced.data.backup.description')}
          inactive={preview}
        >
          <Button
            onClick={() => document.getElementById('file-input')?.click()}
            icon={<UploadIcon />}
            label={t('common.actions.import')}
          />

          <Button
            onClick={() => void save()}
            icon={<DownloadIcon />}
            label={t('common.actions.export')}
          />
        </Row>

        <Row title={t('setups.share.setup')}>
          <Button
            onClick={() => setSetupDialog({ kind: 'share' })}
            icon={<Share2Icon />}
            label={t('setups.share.button')}
          />
        </Row>

        <Row title={t('settings.advanced.data.reset.title')} inactive={preview}>
          <Button
            type="destructive"
            onClick={() => setResetting(true)}
            icon={<RotateCcwIcon />}
            label={t('common.actions.reset')}
          />
        </Row>
      </Group>

      <FileUpload id="file-input" accept="application/json" onLoad={importSettings} />

      <Modal
        open={uploaded !== null}
        onClose={() => setUploaded(null)}
        title={t('settings.advanced.data.backup.export_title')}
      >
        {uploaded && <ExportModal uploaded={uploaded} onClose={() => setUploaded(null)} />}
      </Modal>

      <Modal
        open={resetting}
        onClose={() => setResetting(false)}
        title={t('settings.advanced.reset.title')}
      >
        <ResetModal modalClose={() => setResetting(false)} />
      </Modal>
    </>
  );
}

export function GeneralOptions({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();
  const language = useLanguage();
  const styles = useSetting('app.styles');

  const tabName = t('settings.advanced.tab_name.title');
  const timezone = t('settings.advanced.timezone.title');
  const customCss = t('settings.advanced.custom_css.title');

  if (currentSubSection === 'custom-css') {
    return (
      <>
        <Header title={customCss} />
        {styles && (
          <Group>
            <Row title={t('settings.advanced.setup_styles.title')}>
              <Button
                onClick={() => setSetting('app.styles', '')}
                label={t('common.actions.remove')}
              />
            </Row>
          </Group>
        )}

        <CssEditor
          name="app.customCss"
          label={customCss}
          placeholder={'[data-widget-type="time"] [data-part="clock"] {\n  letter-spacing: 4px;\n}'}
        />

        <Group
          title={t('settings.advanced.custom_css.parts')}
          description={
            <code className="font-mono! select-text">
              {'[data-widget-type="time"] [data-part="clock"]'}
            </code>
          }
        >
          <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-1.5 px-4 py-3 text-[12px] leading-[1.5] select-text *:font-mono! max-md:grid-cols-1 [&_*]:font-mono!">
            {Object.entries(PARTS).map(([type, parts]) => (
              <div key={type} className="flex gap-3">
                <dt className="w-20 shrink-0 text-foreground">{type}</dt>
                <dd className="m-0 min-w-0 text-muted-foreground">{parts.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </Group>
      </>
    );
  }

  return (
    <>
      <Header title={t('settings.groups.general')} />

      <Group>
        <Row
          title={t('settings.language.title')}
          description={allLanguages.find(({ code }) => code === language)?.native}
          onClick={() => onSubSectionChange('language', sectionName)}
        />

        <Row
          title={t('settings.keybinds.title')}
          onClick={() => onSubSectionChange('keybinds', sectionName)}
        />

        <Row title={tabName} reset="app.tabName">
          <Text name="app.tabName" label={tabName} placeholder={t('app.tab_name')} />
        </Row>

        <TabIconRow />

        <Row title={timezone} reset="app.timezone">
          <Dropdown
            label={timezone}
            name="app.timezone"
            searchable
            items={[
              { value: 'auto', text: t('settings.advanced.timezone.automatic') },
              ...timezones.map((zone: string) => ({ value: zone, text: zone })),
            ]}
          />
        </Row>
      </Group>

      <Group title={t('settings.advanced.privacy')}>
        <SwitchRow
          name="app.offlineMode"
          title={t('settings.advanced.offline_mode.title')}
          onChange={() => {
            requestNewBackground();
            requestNewQuote();
          }}
        />

        <SwitchRow
          name="app.imageProxy"
          title={t('settings.advanced.marketplace_img_proxy.title')}
        />
      </Group>

      <DataGroup />

      <Group title={t('settings.advanced.customisation')}>
        <Row
          title={customCss}

          onClick={() => onSubSectionChange('custom-css', sectionName)}
        />
      </Group>
    </>
  );
}
