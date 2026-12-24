import { DownloadIcon, RotateCcwIcon, Share2Icon, UploadIcon } from 'lucide-react';
import { useState } from 'react';
import { useStore } from 'zustand';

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

import { exportSettings } from '@/features/settings/api/export';
import { importSettings } from '@/features/settings/api/import';
import { allLanguages } from '@/features/settings/api/languages';
import { SyncRows } from '@/features/settings/sections/sync-rows';
import type { SectionProps } from '@/features/settings/settings';
import timezones from '@/features/time/timezones.json';
import { WIDGETS, type WidgetType } from '@/features/widgets/definitions';
import { PARTS } from '@/features/widgets/parts';

function DataGroup() {
  const t = useT();
  const preview = useStore(uiStore, (state) => state.welcome === 'preview');

  const [resetting, setResetting] = useState(false);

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
            onClick={() => exportSettings()}
            icon={<DownloadIcon />}
            label={t('common.actions.export')}
          />
        </Row>

        <Row title={t('setups.share.setup')} description={t('setups.share.settings_description')}>
          <Button
            onClick={() => setSetupDialog({ kind: 'share' })}
            icon={<Share2Icon />}
            label={t('setups.share.button')}
          />
        </Row>

        <Row
          title={t('settings.advanced.data.reset.title')}
          description={t('settings.advanced.data.reset.description')}
          inactive={preview}
        >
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
  const customCssDescription = t('settings.advanced.custom_css.description');

  if (currentSubSection === 'custom-css') {
    return (
      <>
        <Header title={customCss} description={customCssDescription} />
        {styles && (
          <Group>
            <Row
              title={t('settings.advanced.setup_styles.title')}
              description={t('settings.advanced.setup_styles.description')}
            >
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

        <Group title={t('settings.advanced.custom_css.parts')}>
          {Object.entries(PARTS).map(([type, parts]) => (
            <Row
              key={type}
              title={t(WIDGETS[type as WidgetType].title)}
              description={
                <code className="font-mono! select-text">
                  {`[data-widget-type="${type}"]`} {parts.join(', ')}
                </code>
              }
            />
          ))}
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
          description={t('settings.keybinds.summary')}
          onClick={() => onSubSectionChange('keybinds', sectionName)}
        />

        <Row
          title={tabName}
          description={t('settings.advanced.tab_name.description')}
          reset="app.tabName"
        >
          <Text name="app.tabName" label={tabName} placeholder={t('app.tab_name')} />
        </Row>

        <Row
          title={timezone}
          description={t('settings.advanced.timezone.description')}
          reset="app.timezone"
        >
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
          description={t('settings.advanced.offline_mode.description')}
          onChange={() => {
            requestNewBackground();
            requestNewQuote();
          }}
        />

        <SwitchRow
          name="app.imageProxy"
          title={t('settings.advanced.marketplace_img_proxy.title')}
          description={t('settings.advanced.marketplace_img_proxy.description')}
        />
      </Group>

      <DataGroup />

      <Group title={t('settings.advanced.customisation')}>
        <Row
          title={customCss}
          description={customCssDescription}
          onClick={() => onSubSectionChange('custom-css', sectionName)}
        />
      </Group>
    </>
  );
}
