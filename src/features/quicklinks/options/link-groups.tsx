import { Field } from '@mue/ui/field';
import { Input } from '@mue/ui/input';
import { FolderIcon, FolderPlusIcon } from 'lucide-react';
import { useState } from 'react';

import { modalFooter, panelRows, smallModal } from '@/components/classes';
import { Group } from '@/components/settings/group';
import { SortableRow } from '@/components/settings/sortable-row';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { ModalHeader } from '@/components/ui/modal-header';
import { Sortable } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';
import { undoToast } from '@/lib/undo-toast';

import { addGroup, removeGroup, renameGroup } from '@/features/quicklinks/api/links/groups';
import type { QuickLinkGroup } from '@/features/quicklinks/api/links/groups-utils';

type DialogProps = {
  title: string;
  name?: string;
  label: string;
  onSave: (name: string) => void;
  onClose: () => void;
};

function NameDialog({ title, name: current = '', label, onSave, onClose }: DialogProps) {
  const t = useT();

  const [name, setName] = useState(current);

  const save = () => {
    if (name.trim()) {
      onSave(name.trim());
      onClose();
    }
  };

  return (
    <div className={smallModal}>
      <ModalHeader title={title} onClose={onClose} />

      <Field label={t('quicklinks.settings.groups.name')}>
        <Input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              save();
            }
          }}
          autoFocus
        />
      </Field>

      <div className={modalFooter}>
        <Button onClick={onClose} label={t('common.actions.cancel')} />
        <Button type="primary" onClick={save} disabled={!name.trim()} label={label} />
      </div>
    </div>
  );
}

export function AddGroupButton() {
  const t = useT();
  const scope = useWidgetScope();

  const [adding, setAdding] = useState(false);

  const title = t('quicklinks.settings.groups.new');
  const close = () => setAdding(false);

  return (
    <>
      <Button onClick={() => setAdding(true)} icon={<FolderPlusIcon />} label={title} />

      <Modal open={adding} onClose={close} title={title}>
        <NameDialog
          title={title}
          label={t('common.actions.add')}
          onSave={(name) => addGroup(name, scope)}
          onClose={close}
        />
      </Modal>
    </>
  );
}

export function LinkGroups({ disabled }: { disabled: boolean }) {
  const t = useT();
  const scope = useWidgetScope();
  const { setSetting } = useSettingActions();
  const groups = useSetting('quicklinks.groups');
  const links = useSetting('quicklinks.links');

  const [renaming, setRenaming] = useState<QuickLinkGroup | null>(null);

  const title = t('quicklinks.settings.groups.rename');
  const close = () => setRenaming(null);

  const remove = ({ id, name }: QuickLinkGroup) => {
    undoToast(t('quicklinks.settings.groups.deleted', { name }), removeGroup(id, scope));
  };

  if (!groups.length) {
    return null;
  }

  return (
    <div className="mt-4 flex flex-col gap-2.5">
      <Group title={t('quicklinks.settings.grouping.title')} />

      <Sortable
        items={groups}
        getId={({ id }) => id}
        onChange={(next) => setSetting('quicklinks.groups', next)}
      >
        <ul className={panelRows}>
          {groups.map((group) => (
            <SortableRow
              key={group.id}
              id={group.id}
              icon={<FolderIcon />}
              title={group.name}
              url={t('quicklinks.settings.groups.link_count', {
                count: links.filter(({ groupId }) => groupId === group.id).length,
              })}
              disabled={disabled}
              onEdit={() => setRenaming(group)}
              onRemove={() => remove(group)}
            />
          ))}
        </ul>
      </Sortable>

      <Modal open={renaming !== null} onClose={close} title={title}>
        {renaming && (
          <NameDialog
            title={title}
            name={renaming.name}
            label={t('quicklinks.widget.save')}
            onSave={(name) => renameGroup(renaming.id, name, scope)}
            onClose={close}
          />
        )}
      </Modal>
    </div>
  );
}
