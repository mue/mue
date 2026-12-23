import { arrayMove } from '@dnd-kit/sortable';
import type { DragEndEvent } from '@dnd-kit/core';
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
import Modal from 'react-modal';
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
import { AddWidgetModal, type WidgetFields } from '@/features/widgets/add-widget-modal';
import { CustomWidgetList, type CustomWidget } from '@/features/widgets/custom-widget-list';
import timezones from '@/features/time/timezones.json';
import { isExtension, setRawSetting, SYNC_TOGGLE, useRawSetting } from '@/lib/settings';
import { isValidUrl } from '@/utils/is-valid-url';
import { clearBackgroundQueues } from '@/features/background/api/queue-operations';
import { exportSettings } from '@/features/settings/api/export';
import { importSettings } from '@/features/settings/api/import';
import {
  emptyItems,
  emptyMessage,
  emptyNewMessage,
  subtitleStyle,
  titleStyle,
} from '@/components/classes';
import { cn } from 'cn';

const widgetSection = 'widgets.settings';
const modal = {
  className: 'Modal resetmodal mainModal',
  overlayClassName: 'Overlay resetoverlay',
  closeTimeoutMS: 100,
  ariaHideApp: false,
};

type Props = {
  currentSubSection?: string | null;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  sectionName: string;
};

const parse = (raw: string | undefined): CustomWidget[] => {
  try {
    return JSON.parse(raw || '[]');
  } catch {
    return [];
  }
};

const uniqueId = (name: string, widgets: CustomWidget[], self?: string) => {
  const base = (name || 'widget').toLowerCase().replace(/[^a-z0-9]/g, '-');
  const taken = widgets.filter((widget) => widget.key !== self).map((widget) => widget.id || '');
  let id = base;
  for (let counter = 1; taken.includes(id); counter++) id = `${base}-${counter}`;
  return id;
};

function DataSection() {
  const t = useT();
  const [resetting, setResetting] = useState(false);

  if (useRawSetting('welcomePreview') === 'true') {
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
        <FileUpload
          id="file-input"
          accept="application/json"
          type="settings"
          loadFunction={(file: string) => importSettings(file)}
        />
      </Row>
      <Modal {...modal} onRequestClose={() => setResetting(false)} isOpen={resetting}>
        <ResetModal modalClose={() => setResetting(false)} />
      </Modal>
    </>
  );
}

function WidgetSection() {
  const t = useT();
  const widgets = parse(useRawSetting('customWidgets'));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CustomWidget | null>(null);
  const [error, setError] = useState('');

  const save = (next: CustomWidget[]) => {
    setRawSetting('customWidgets', JSON.stringify(next));
  };

  const close = () => {
    setOpen(false);
    setError('');
    setEditing(null);
  };

  const submit = ({ name, url, position, renderAbove }: WidgetFields) => {
    const label = name || 'Widget';
    const fields = {
      name: label,
      position: position || 'center',
      renderAbove: renderAbove || false,
    };

    if (editing) {
      save(
        widgets.map((widget) =>
          widget.key === editing.key
            ? {
                ...widget,
                ...fields,
                url,
                id:
                  widget.name !== label || !widget.id
                    ? uniqueId(label, widgets, widget.key)
                    : widget.id,
              }
            : widget,
        ),
      );
      close();
      return;
    }

    const full = url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
    if (!isValidUrl(full)) {
      setError(t('quicklinks.widget.url_error'));
      return;
    }

    save([
      ...widgets,
      {
        ...fields,
        url: full,
        id: uniqueId(label, widgets),
        key: Date.now().toString() + Math.random().toString(36).substring(2),
      },
    ]);
    close();
  };

  const move = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = widgets.findIndex((widget) => widget.key === active.id);
    const to = widgets.findIndex((widget) => widget.key === over.id);
    if (from !== -1 && to !== -1) save(arrayMove(widgets, from, to));
  };

  const add = (
    <Button
      type="settings"
      onClick={() => setOpen(true)}
      icon={<MdWidgets />}
      label={t('widgets.settings.add')}
    />
  );

  return (
    <>
      <Row>
        <Content title={t('widgets.settings.title')} subtitle={t('widgets.settings.description')} />
        <Action>{add}</Action>
      </Row>
      {widgets.length === 0 ? (
        <div className="grid h-[400px] place-items-center [&_button]:px-5">
          <div className={emptyNewMessage}>
            <MdWidgets />
            <span className={titleStyle}>{t('widgets.settings.empty.title')}</span>
            <span className={subtitleStyle}>{t('widgets.settings.empty.description')}</span>
            {add}
          </div>
        </div>
      ) : (
        <div className="flex w-full flex-col gap-[25px] pb-[50px]">
          <CustomWidgetList
            widgets={widgets}
            onMove={move}
            onEdit={(widget) => {
              setEditing(widget);
              setOpen(true);
            }}
            onRemove={(key) => save(widgets.filter((widget) => widget.key !== key))}
          />
        </div>
      )}
      <Modal {...modal} onRequestClose={close} isOpen={open}>
        <AddWidgetModal
          key={editing?.key ?? 'new'}
          error={error}
          editing={editing}
          onSave={submit}
          onClose={close}
        />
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
            <Text name="customcss" textarea customcss />
          </Action>
        </Row>
      ),
    },
    customwidget: { title: `${widgetSection}.title` as const, content: <WidgetSection /> },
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
            <Switch name={SYNC_TOGGLE} element=".other" />
          </Action>
        </Row>
      )}
      <Row>
        <Content
          title={t('settings.advanced.offline_mode.title')}
          subtitle={t('settings.advanced.offline_mode.description')}
        />
        <Action>
          <Switch name="offlineMode" element=".other" />
        </Action>
      </Row>
      <Row>
        <Content
          title={t('settings.advanced.marketplace_img_proxy.title')}
          subtitle={t('settings.advanced.marketplace_img_proxy.description')}
        />
        <Action>
          <Switch
            name="marketplaceDDGProxy"
            element=".other"
            onChange={() => clearBackgroundQueues('all')}
          />
        </Action>
      </Row>
      <Row>
        <Content
          title={t('settings.advanced.timezone.title')}
          subtitle={t('settings.advanced.timezone.description')}
        />
        <Action>
          <Dropdown
            name="timezone"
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
          <Text name="tabName" default={t('app.tab_name')} />
        </Action>
      </Row>
      <Row final>
        <Content
          title={t('settings.experimental.title')}
          subtitle={t('settings.advanced.experimental_warning')}
        />
        <Action>
          <Switch name="experimental" text={t('settings.controls.enabled')} element=".other" />
        </Action>
      </Row>
    </>
  );
}

export default AdvancedOptions;
