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

import { readIcon } from '@/features/quicklinks/api/icons/link-icon';
import { suggestName } from '@/features/quicklinks/api/links/suggest-name';

type Editable = {
  name: string;
  url: string;
  icon?: string;
  iconType?: unknown;
  iconData?: unknown;
  groupId?: string | null;
};

type ChosenGroup = { id: string; name: string };

export type LinkValues = {
  name: string;
  url: string;
  icon: string;
  iconType: string;
  iconData: unknown;
  group: ChosenGroup;
};

type Props = {
  link: Editable | null;
  groups: ChosenGroup[];
  urlError: string;
  iconError: string;
  onSave: (values: LinkValues) => void;
  onClose: () => void;
};

const NEW_GROUP = 'new';

export function AddModal({ link, groups, urlError, iconError, onSave, onClose }: Props) {
  const t = useT();

  const [name, setName] = useState(link?.name ?? '');
  const [url, setUrl] = useState(link?.url ?? '');
  const [icon, setIcon] = useState(link?.icon ?? '');

  const [iconType, setIconType] = useState(
    typeof link?.iconType === 'string' ? link.iconType : 'auto',
  );

  const [iconData, setIconData] = useState<unknown>(link?.iconData ?? null);
  const [settledUrl, setSettledUrl] = useState(url);
  const [uploadError, setUploadError] = useState('');

  const [groupId, setGroupId] = useState(
    groups.some(({ id }) => id === link?.groupId) ? link!.groupId! : '',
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

    const data = await readIcon(chosen).catch(() => null);

    if (data) {
      setIconData(data);
    }

    setUploadError(data ? '' : t('quicklinks.widget.upload_error'));
  };

  const submit = () => {
    const group = groupId === NEW_GROUP ? { id: '', name: groupName } : { id: groupId, name: '' };

    onSave({ name: name.trim() || suggested, url, icon, iconType, iconData, group });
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
        title={link ? t('quicklinks.widget.edit') : t('quicklinks.widget.new')}
        onClose={onClose}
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
        <Button onClick={onClose} label={t('common.actions.cancel')} />

        <Button
          type="primary"
          onClick={submit}
          label={link ? t('quicklinks.widget.save') : t('common.actions.add')}
        />
      </div>
    </div>
  );
}
