import { CircleAlertIcon, DownloadIcon, RotateCcwIcon, UploadIcon } from 'lucide-react';
import { useState } from 'react';
import { useStore } from 'zustand';

import { emptyItems } from '@/components/classes';
import { ResetModal } from '@/components/modals/reset-modal';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FileUpload } from '@/components/settings/controls/file-upload';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row, SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { isExtension } from '@/lib/storage/backend';
import { uiStore } from '@/lib/ui';

import { exportSettings } from '@/features/settings/api/export';
import { importSettings } from '@/features/settings/api/import';
import type { SectionProps } from '@/features/settings/settings';
import timezones from '@/features/time/timezones.json';

function DataSection() {
  const t = useT();
  const [resetting, setResetting] = useState(false);

  if (useStore(uiStore, (state) => state.welcome === 'preview')) {
    return (
      <EmptyState
        className={emptyItems}
        icon={<CircleAlertIcon />}
        title={t('settings.advanced.preview_data_disabled.title')}
        description={t('settings.advanced.preview_data_disabled.description')}
      />
    );
  }

  return (
    <>
      <Group>
        <Row title={t('common.actions.export')} description={t('settings.advanced.data.export')}>
          <Button
            onClick={() => exportSettings()}
            icon={<DownloadIcon />}
            label={t('common.actions.export')}
          />
        </Row>

        <Row title={t('common.actions.import')} description={t('settings.advanced.data.import')}>
          <Button
            onClick={() => document.getElementById('file-input')?.click()}
            icon={<UploadIcon />}
            label={t('common.actions.import')}
          />
        </Row>

        <Row title={t('common.actions.reset')} description={t('settings.advanced.data.reset')}>
          <Button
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

export function AdvancedOptions({
  currentSubSection,
  onSubSectionChange,
  sectionName,
}: SectionProps) {
  const t = useT();

  const sub = {
    data: { title: 'settings.advanced.data.title' as const, content: <DataSection /> },
    customcss: {
      title: 'settings.advanced.custom_css.title' as const,
      content: (
        <Group>
          <Row
            stacked
            title={t('settings.advanced.custom_css.title')}
            description={t('settings.advanced.custom_css.description')}
          >
            <Text name="app.customCss" label={t('settings.advanced.custom_css.title')} code />
          </Row>
        </Group>
      ),
    },
  }[currentSubSection ?? ''];

  if (sub) {
    return (
      <>
        <Header title={t(sub.title)} />
        {sub.content}
      </>
    );
  }

  const open = (name: string) => () => onSubSectionChange(name, sectionName);

  const timezone = t('settings.advanced.timezone.title');
  const tabName = t('settings.advanced.tab_name.title');

  return (
    <>
      <Header title={t('settings.advanced.title')} />

      <Group>
        <Row
          title={t('settings.advanced.data.title')}
          description={t('settings.advanced.data.description')}
          onClick={open('data')}
        />

        <Row
          title={t('settings.advanced.custom_css.title')}
          description={t('settings.advanced.custom_css.description')}
          onClick={open('customcss')}
        />
      </Group>

      <Group>
        <Row title={tabName} description={t('settings.advanced.tab_name.description')}>
          <Text name="app.tabName" label={tabName} placeholder={t('app.tab_name')} />
        </Row>

        <Row title={timezone} description={t('settings.advanced.timezone.description')}>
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

      <Group>
        {isExtension && (
          <SwitchRow
            name="app.sync"
            title={t('settings.advanced.sync.title')}
            description={t('settings.advanced.sync.description')}
            element=".other"
          />
        )}

        <SwitchRow
          name="app.offlineMode"
          title={t('settings.advanced.offline_mode.title')}
          description={t('settings.advanced.offline_mode.description')}
          element=".other"
        />

        <SwitchRow
          name="app.imageProxy"
          title={t('settings.advanced.marketplace_img_proxy.title')}
          description={t('settings.advanced.marketplace_img_proxy.description')}
          element=".other"
        />

        <SwitchRow
          name="experimental.enabled"
          title={t('settings.experimental.title')}
          description={t('settings.advanced.experimental_warning')}
          element=".other"
        />
      </Group>
    </>
  );
}
