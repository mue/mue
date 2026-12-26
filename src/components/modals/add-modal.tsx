import { Field } from '@mue/ui/field';
import { cn } from 'cn';
import { ImageIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';

import { modalFooter, smallModal } from '@/components/classes';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Text } from '@/components/settings/controls/text';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { SmartIcon } from '@/components/ui/smart-icon';
import { useT } from '@/lib/i18n';
import { withProtocol } from '@/utils/links/with-protocol';

import { IconService } from '@/features/quicklinks/api/icons/icon-service';
import { suggestName } from '@/features/quicklinks/api/links/suggest-name';

type Editable = {
  name: string;
  url: string;
  icon?: string;
  iconType?: unknown;
  iconData?: unknown;
  groupId?: string | null;
};

export type ChosenGroup = { id: string; name: string };

type Props<T extends Editable> = {
  urlError: string;
  iconError: string;
  addLink: (
    name: string,
    url: string,
    icon: string,
    iconType: string,
    iconData: unknown,
    group: ChosenGroup,
  ) => void;
  editLink: (
    original: T,
    name: string,
    url: string,
    icon: string,
    iconType: string,
    iconData: unknown,
    group: ChosenGroup,
  ) => void;
  groups: ChosenGroup[];
  edit: boolean;
  editData: T | null;
  closeModal: () => void;
};

const NEW_GROUP = 'new';

export function AddModal<T extends Editable>({
  urlError,
  iconError,
  addLink,
  closeModal,
  edit,
  editData,
  editLink,
  groups,
}: Props<T>) {
  const t = useT();

  const current = edit ? editData : null;

  const [name, setName] = useState(current?.name ?? '');
  const [url, setUrl] = useState(current?.url ?? '');
  const [icon, setIcon] = useState(current?.icon ?? '');

  const [iconType, setIconType] = useState(
    typeof current?.iconType === 'string' ? current.iconType : 'auto',
  );

  const [iconData, setIconData] = useState<unknown>(current?.iconData ?? null);
  const [settledUrl, setSettledUrl] = useState(url);
  const [uploadError, setUploadError] = useState('');

  const [groupId, setGroupId] = useState(
    groups.some(({ id }) => id === current?.groupId) ? current!.groupId! : '',
  );

  const [groupName, setGroupName] = useState('');

  const address = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);

  const urlLabel = t('quicklinks.widget.url');
  const nameLabel = t('quicklinks.widget.name');
  const groupLabel = t('quicklinks.widget.group');
  const groupNameLabel = t('quicklinks.settings.groups.name');
  const typeLabel = t('quicklinks.icon_type.title');
  const iconLabel = t(
    iconType === 'emoji'
      ? 'quicklinks.icon_type.options.emoji'
      : 'quicklinks.icon_type.options.custom_url',
  );

  const suggested = suggestName(url);

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];

    if (!chosen) {
      return;
    }

    try {
      const data: string = await IconService.uploadCustomIcon(chosen);

      setIconData(data);
      setUploadError('');
    } catch (error) {
      setUploadError((error as Error).message);
    }
  };

  const submit = () => {
    const finalName = name.trim() || suggested;
    const group = groupId === NEW_GROUP ? { id: '', name: groupName } : { id: groupId, name: '' };

    if (edit && editData) {
      editLink(editData, finalName, url, icon, iconType, iconData, group);
    } else {
      addLink(finalName, url, icon, iconType, iconData, group);
    }
  };

  const keyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      submit();
    }
  };

  useEffect(() => {
    const frame = requestAnimationFrame(() => address.current?.querySelector('input')?.focus());

    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className={cn(smallModal, 'w-[480px]')} onKeyDown={keyDown}>
      <ModalHeader
        title={edit ? t('quicklinks.widget.edit') : t('quicklinks.widget.new')}
        onClose={closeModal}
      />

      <div ref={address} onBlur={() => setSettledUrl(url.trim())}>
        <Field label={urlLabel} error={urlError}>
          <Text
            label={urlLabel}
            value={url}
            fullWidth
            onChange={setUrl}
            placeholder={t('quicklinks.widget.url_placeholder')}
          />
        </Field>
      </div>

      <Field label={nameLabel}>
        <Text
          label={nameLabel}
          value={name}
          fullWidth
          onChange={setName}
          placeholder={suggested || t('quicklinks.widget.name_placeholder')}
        />
      </Field>

      <Field label={typeLabel} error={uploadError}>
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center">
            <SmartIcon
              key={settledUrl}
              item={{
                name: name || suggested || '?',
                url: settledUrl && withProtocol(settledUrl),
                icon,
                iconType,
                iconData,
              }}
              size={28}
            />
          </span>

          <div className="min-w-0 flex-1">
            <Dropdown
              label={typeLabel}
              value={iconType}
              fullWidth
              onChange={setIconType}
              items={[
                { value: 'auto', text: t('quicklinks.icon_type.options.auto') },
                { value: 'letter', text: t('quicklinks.icon_type.options.letter') },
                { value: 'emoji', text: t('quicklinks.icon_type.options.emoji') },
                { value: 'custom_upload', text: t('quicklinks.icon_type.options.upload') },
                { value: 'custom_url', text: t('quicklinks.icon_type.options.custom_url') },
              ]}
            />
          </div>

          {iconType === 'custom_upload' && (
            <>
              <input ref={file} type="file" accept="image/*" onChange={upload} hidden />

              <Button
                onClick={() => file.current?.click()}
                icon={<ImageIcon />}
                label={t('quicklinks.widget.choose_image')}
              />
            </>
          )}
        </div>
      </Field>

      {(iconType === 'custom_url' || iconType === 'emoji') && (
        <Field label={iconLabel} error={iconError}>
          <Text
            label={iconLabel}
            value={icon}
            fullWidth
            onChange={setIcon}
            placeholder={
              iconType === 'emoji' ? undefined : t('quicklinks.widget.icon_url_placeholder')
            }
          />
        </Field>
      )}

      <Field label={groupLabel}>
        <Dropdown
          label={groupLabel}
          value={groupId}
          fullWidth
          onChange={setGroupId}
          items={[
            { value: '', text: t('quicklinks.widget.no_group') },
            ...groups.map(({ id, name }) => ({ value: id, text: name })),
            { value: NEW_GROUP, text: t('quicklinks.settings.groups.new') },
          ]}
        />
      </Field>

      {groupId === NEW_GROUP && (
        <Field label={groupNameLabel}>
          <Text label={groupNameLabel} value={groupName} fullWidth onChange={setGroupName} />
        </Field>
      )}

      <div className={modalFooter}>
        <Button onClick={closeModal} label={t('common.actions.cancel')} />

        <Button
          type="primary"
          onClick={submit}
          label={edit ? t('quicklinks.widget.save') : t('common.actions.add')}
        />
      </div>
    </div>
  );
}
