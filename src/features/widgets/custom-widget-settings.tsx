import { arrayMove } from '@dnd-kit/sortable';
import type { DragEndEvent } from '@dnd-kit/core';
import { useState } from 'react';
import { MdWidgets } from 'react-icons/md';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n';
import { AddWidgetModal, type WidgetFields } from '@/features/widgets/add-widget-modal';
import { CustomWidgetList, type CustomWidget } from '@/features/widgets/custom-widget-list';
import { setSetting, useSetting } from '@/lib/settings';
import { isValidUrl } from '@/utils/is-valid-url';
import { emptyNewMessage, subtitleStyle, titleStyle } from '@/components/classes';

const uniqueId = (name: string, widgets: CustomWidget[], self?: string) => {
  const base = (name || 'widget').toLowerCase().replace(/[^a-z0-9]/g, '-');
  const taken = widgets.filter((widget) => widget.key !== self).map((widget) => widget.id || '');
  let id = base;
  for (let counter = 1; taken.includes(id); counter++) id = `${base}-${counter}`;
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
