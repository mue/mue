import { useState } from 'react';
import {
  MdCode,
  MdDataUsage,
  MdDownload,
  MdError,
  MdRestartAlt,
  MdUpload,
  MdWidgets,
} from 'react-icons/md';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { ResetModal } from '@/components/modals/reset-modal';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { FileUpload } from '@/components/settings/controls/file-upload';
import { Switch } from '@/components/settings/controls/switch';
import { Text } from '@/components/settings/controls/text';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { Header } from '@/components/settings/header';
import { Section } from '@/components/settings/section';
import { useT } from '@/lib/i18n';
import { CustomWidgetSettings } from '@/features/widgets/custom-widget-settings';
import timezones from '@/features/time/timezones.json';
import { useStore } from 'zustand';
import { isExtension } from '@/lib/storage/backend';
import { uiStore } from '@/lib/ui';
import { exportSettings } from '@/features/settings/api/export';
import { importSettings } from '@/features/settings/api/import';
import { emptyItems, emptyMessage, subtitleStyle, titleStyle } from '@/components/classes';
import { cn } from 'cn';

const widgetSection = 'widgets.settings';
type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

function DataSection() {
  const t = useT();
  const [resetting, setResetting] = useState(false);

  if (useStore(uiStore, (state) => state.welcome === 'preview')) {
    return (
      <div className={emptyItems}>
        <div className={emptyMessage}>
          <div className="flex flex-col items-center gap-[15px]">
            <MdError />
            <span className={cn(titleStyle, 'm-[10px]')}>
              {t('settings.advanced.preview_data_disabled.title')}
            </span>
            <span className={subtitleStyle}>
              {t('settings.advanced.preview_data_disabled.description')}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Row final>
        <Content
          title={t('settings.advanced.data.title')}
          subtitle={t('settings.advanced.data.details')}
        />
        <div className="grid grid-cols-2 gap-5 [&_button]:px-2.5 [&_button]:py-[5px] [&>:first-child]:col-span-2">
          <Button
            onClick={() => setResetting(true)}
            icon={<MdRestartAlt />}
            label={t('common.actions.reset')}
          />
          <Button
            onClick={() => exportSettings()}
            icon={<MdDownload />}
            label={t('common.actions.export')}
          />
          <Button
            onClick={() => document.getElementById('file-input')?.click()}
            icon={<MdUpload />}
            label={t('common.actions.import')}
          />
        </div>
        <FileUpload id="file-input" accept="application/json" onLoad={importSettings} />
      </Row>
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

export function AdvancedOptions({ currentSubSection, onSubSectionChange, sectionName }: Props) {
  const t = useT();
  const sub = {
    data: { title: 'settings.advanced.data.title' as const, content: <DataSection /> },
    customcss: {
      title: 'settings.advanced.custom_css.title' as const,
      content: (
        <Row final>
          <Content
            title={t('settings.advanced.custom_css.title')}
            subtitle={t('settings.advanced.custom_css.description')}
          />
          <Action>
            <Text name="app.customCss" textarea customcss />
          </Action>
        </Row>
      ),
    },
    customwidget: { title: `${widgetSection}.title` as const, content: <CustomWidgetSettings /> },
  }[currentSubSection ?? ''];

  if (sub) {
    return (
      <>
        <Header title={t('settings.advanced.title')} secondaryTitle={t(sub.title)} report={false} />
        {sub.content}
      </>
    );
  }

  const open = (name: string) => () => onSubSectionChange(name, sectionName);

  return (
    <>
      <Header title={t('settings.advanced.title')} report={false} />
      <Section
        title={t('settings.advanced.data.title')}
        subtitle={t('settings.advanced.data.description')}
        onClick={open('data')}
        icon={<MdDataUsage />}
      />
      <Section
        title={t('settings.advanced.custom_css.title')}
        subtitle={t('settings.advanced.custom_css.description')}
        onClick={open('customcss')}
        icon={<MdCode />}
      />
      <Section
        title={t('widgets.settings.title')}
        subtitle={t('widgets.settings.description')}
        onClick={open('customwidget')}
        icon={<MdWidgets />}
      />
      {isExtension && (
        <Row>
          <Content
            title={t('settings.advanced.sync.title')}
            subtitle={t('settings.advanced.sync.description')}
          />
          <Action>
            <Switch name="app.sync" element=".other" />
          </Action>
        </Row>
      )}
      <Row>
        <Content
          title={t('settings.advanced.offline_mode.title')}
          subtitle={t('settings.advanced.offline_mode.description')}
        />
        <Action>
          <Switch name="app.offlineMode" element=".other" />
        </Action>
      </Row>
      <Row>
        <Content
          title={t('settings.advanced.marketplace_img_proxy.title')}
          subtitle={t('settings.advanced.marketplace_img_proxy.description')}
        />
        <Action>
          <Switch name="app.imageProxy" element=".other" />
        </Action>
      </Row>
      <Row>
        <Content
          title={t('settings.advanced.timezone.title')}
          subtitle={t('settings.advanced.timezone.description')}
        />
        <Action>
          <Dropdown
            label={t('settings.advanced.timezone.title')}
            name="app.timezone"
            searchable
            items={[
              {
                value: 'auto',
                text: t('settings.advanced.timezone.automatic'),
              },
              ...timezones.map((zone: string) => ({ value: zone, text: zone })),
            ]}
          />
        </Action>
      </Row>
      <Row>
        <Content
          title={t('settings.advanced.tab_name.title')}
          subtitle={t('settings.advanced.tab_name.description')}
        />
        <Action>
          <Text name="app.tabName" placeholder={t('app.tab_name')} />
        </Action>
      </Row>
      <Row final>
        <Content
          title={t('settings.experimental.title')}
          subtitle={t('settings.advanced.experimental_warning')}
        />
        <Action>
          <Switch
            name="experimental.enabled"
            text={t('settings.controls.enabled')}
            element=".other"
          />
        </Action>
      </Row>
    </>
  );
}

export default AdvancedOptions;
