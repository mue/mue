import { Field } from '@mue/ui/field';
import { cn } from 'cn';
import { Link2Icon } from 'lucide-react';
import { useState, type ChangeEvent, type KeyboardEvent } from 'react';

import { modalFooter, smallModal } from '@/components/classes';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Text } from '@/components/settings/controls/text';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';

import { IconService } from '@/features/quicklinks/api/icon-service';

type Editable = {
  name: string;
  url: string;
  icon?: string;
  iconType?: unknown;
  iconData?: unknown;
};

type Props<T extends Editable> = {
  urlError: string;
  iconError: string;
  addLink: (name: string, url: string, icon: string, iconType: string, iconData: unknown) => void;
  editLink: (
    original: T,
    name: string,
    url: string,
    icon: string,
    iconType: string,
    iconData: unknown,
  ) => void;
  edit: boolean;
  editData: T | null;
  closeModal: () => void;
};

const withProtocol = (value: string) => {
  return value && !value.startsWith('http://') && !value.startsWith('https://')
    ? `https://${value}`
    : value;
};

const suggest = (url: string) => {
  try {
    const parts = new URL(withProtocol(url)).hostname.replace(/^www\./, '').split('.');

    return parts.length > 2 && parts[parts.length - 2] === 'co'
      ? (parts[parts.length - 3] ?? '')
      : (parts[0] ?? '');
  } catch {
    return '';
  }
};

export function AddModal<T extends Editable>({
  urlError,
  iconError,
  addLink,
  closeModal,
  edit,
  editData,
  editLink,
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
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState('');

  const urlLabel = t('quicklinks.widget.url');
  const nameLabel = t('quicklinks.widget.name');
  const typeLabel = t('quicklinks.icon_type.title');
  const iconLabel = t(
    iconType === 'emoji'
      ? 'quicklinks.icon_type.options.emoji'
      : 'quicklinks.icon_type.options.custom_url',
  );

  const suggested = !name && url ? suggest(url) : '';

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      const data: string = await IconService.uploadCustomIcon(file);

      setIconData(data);
      setPreview(data);
      setUploadError('');
    } catch (error) {
      setUploadError((error as Error).message);
    }
  };

  const submit = () => {
    const finalName = name || suggested || '';

    if (edit && editData) {
      editLink(editData, finalName, url, icon, iconType, iconData);
    } else {
      addLink(finalName, url, icon, iconType, iconData);
    }
  };

  const keyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className={cn(smallModal, 'w-[480px]')} onKeyDown={keyDown}>
      <ModalHeader
        title={edit ? t('quicklinks.widget.edit') : t('quicklinks.widget.new')}
        onClose={closeModal}
      />

      <Field label={urlLabel} error={urlError}>
        <Text
          label={urlLabel}
          value={url}
          fullWidth
          onChange={(value) => setUrl(withProtocol(value))}
          placeholder={t('quicklinks.widget.url_placeholder')}
        />
      </Field>

      <Field
        label={nameLabel}
        hint={suggested && t('quicklinks.widget.suggested', { name: suggested })}
      >
        <Text
          label={nameLabel}
          value={name}
          fullWidth
          onChange={setName}
          placeholder={suggested || t('quicklinks.widget.name_placeholder')}
        />
      </Field>

      <Field label={typeLabel} error={uploadError}>
        <Dropdown
          label={typeLabel}
          value={iconType}
          fullWidth
          onChange={setIconType}
          items={[
            { value: 'auto', text: t('quicklinks.icon_type.options.auto') },
            { value: 'custom_url', text: t('quicklinks.icon_type.options.custom_url') },
            { value: 'custom_upload', text: t('quicklinks.icon_type.options.upload') },
            { value: 'emoji', text: t('quicklinks.icon_type.options.emoji') },
            { value: 'letter', text: t('quicklinks.icon_type.options.letter') },
          ]}
        />

        {iconType === 'custom_upload' && (
          <div className="flex items-center gap-3 text-[14px]">
            <input type="file" accept="image/*" onChange={upload} className="min-w-0 flex-1" />

            {preview && (
              <img
                src={preview}
                alt={t('common.alt_text.preview')}
                className="size-9 rounded-[8px] object-contain"
              />
            )}
          </div>
        )}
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

      <div className={modalFooter}>
        <Button onClick={closeModal} label={t('common.actions.cancel')} />

        <Button
          type="primary"
          onClick={submit}
          icon={<Link2Icon />}
          label={edit ? t('common.actions.edit') : t('common.actions.add')}
        />
      </div>
    </div>
  );
}
