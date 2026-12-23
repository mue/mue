import { BlocksIcon } from 'lucide-react';
import { useState } from 'react';

import { Action, Content, Row } from '@/components/settings/settings-item';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { isValidUrl } from '@/utils/is-valid-url';
import { withProtocol } from '@/utils/with-protocol';

import { AddWidgetModal, type WidgetFields } from '@/features/widgets/add-widget-modal';
import { CustomWidgetList, type CustomWidget } from '@/features/widgets/custom-widget-list';

const uniqueId = (name: string, widgets: CustomWidget[], self?: string) => {
  const base = (name || 'widget').toLowerCase().replace(/[^a-z0-9]/g, '-');
  const taken = widgets.filter((widget) => widget.key !== self).map((widget) => widget.id || '');
  let id = base;

  for (let counter = 1; taken.includes(id); counter++) {
    id = `${base}-${counter}`;
  }

  return id;
};

export function CustomWidgetSettings() {
  const t = useT();
  const widgets = useSetting('widgets.custom');

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CustomWidget | null>(null);
  const [error, setError] = useState('');

  const save = (next: CustomWidget[]) => setSetting('widgets.custom', next);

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

    const full = withProtocol(url);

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

  const add = (
    <Button
      type="settings"
      onClick={() => setOpen(true)}
      icon={<BlocksIcon />}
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
        <EmptyState
          icon={<BlocksIcon />}
          title={t('widgets.settings.empty.title')}
          description={t('widgets.settings.empty.description')}
        >
          {add}
        </EmptyState>
      ) : (
        <div className="flex w-full flex-col gap-[25px] pb-[50px]">
          <CustomWidgetList
            widgets={widgets}
            onChange={save}
            onEdit={(widget) => {
              setEditing(widget);
              setOpen(true);
            }}
            onRemove={(key) => save(widgets.filter((widget) => widget.key !== key))}
          />
        </div>
      )}

      <Modal
        open={open}
        onClose={close}
        title={editing ? t('widgets.settings.edit') : t('widgets.settings.new')}
      >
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
