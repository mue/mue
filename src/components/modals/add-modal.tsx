import { useEffect, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { MdAddLink, MdClose } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Text } from '@/components/settings/controls/text';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n/translation-context';
import { removeRawSetting, setRawSetting } from '@/lib/settings';
import { IconService } from '@/features/quicklinks/api/icon-service';
import { cn } from 'cn';
import {
  addModal,
  addModalBody,
  addModalFooter,
  closeButton,
  modalHeader,
  titleStyle,
} from '@/components/classes';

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

const keys = {
  name: 'quicklink_modal_name',
  url: 'quicklink_modal_url',
  iconType: 'quicklink_modal_iconType',
  iconUrl: 'quicklink_modal_icon_url',
  emoji: 'quicklink_modal_emoji',
};

const withProtocol = (value: string) =>
  value && !value.startsWith('http://') && !value.startsWith('https://')
    ? `https://${value}`
    : value;

const suggest = (url: string) => {
  try {
    const parts = new URL(withProtocol(url)).hostname.split('.');
    return parts.length > 2 && parts[parts.length - 2] === 'co'
      ? (parts[parts.length - 3] ?? '')
      : (parts[0] ?? '');
  } catch {
    return '';
  }
};

const label =
  'flex items-center gap-1 text-[12px] font-medium tracking-[0.5px] text-glass-muted uppercase';
const span2 = 'col-span-2 flex flex-col gap-2';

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
  const suggested = !name && url ? suggest(url) : '';

  useEffect(() => {
    Object.values(keys).forEach((key) => removeRawSetting(key));
    if (!current) return;
    setRawSetting(keys.name, current.name);
    setRawSetting(keys.url, current.url);
    setRawSetting(keys.iconType, iconType);
    if (iconType === 'custom_url') setRawSetting(keys.iconUrl, current.icon ?? '');
    if (iconType === 'emoji') setRawSetting(keys.emoji, current.icon ?? '');
  }, []);

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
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
    if (edit && editData) editLink(editData, finalName, url, icon, iconType, iconData);
    else addLink(finalName, url, icon, iconType, iconData);
  };

  const keyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  const close = t('modals.welcome.buttons.close');

  return (
    <div className={cn(addModal, 'w-[600px] max-w-[90vw]')} onKeyDown={keyDown}>
      <div className={modalHeader}>
        <span className={titleStyle}>
          {edit ? t('widgets.quicklinks.edit') : t('widgets.quicklinks.new')}
        </span>
        <Hint label={close}>
          <button
            type="button"
            className={cn(
              closeButton,
              'float-none! grid! h-auto! bg-transparent! p-[15px]! shadow-none!',
            )}
            onClick={closeModal}
            aria-label={close}
          >
            <MdClose />
          </button>
        </Hint>
      </div>
      <div className={addModalBody}>
        <div className="col-span-2 grid grid-cols-[1fr_1fr] gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <label className={label}>{t('widgets.quicklinks.name')}</label>
              {suggested && (
                <span className="text-[11px] whitespace-nowrap text-[#ff5c25] opacity-80">
                  {t('widgets.quicklinks.suggested', { name: suggested })}
                </span>
              )}
            </div>
            <Text
              name={keys.name}
              fullWidth
              onChange={setName}
              placeholder={suggested || t('widgets.quicklinks.name_placeholder')}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className={label}>
              {t('widgets.quicklinks.url')}
              <span className="text-[#ff5c25]">*</span>
            </label>
            <Text
              name={keys.url}
              fullWidth
              onChange={(value) => setUrl(withProtocol(value))}
              placeholder={t('widgets.quicklinks.url_placeholder')}
            />
          </div>
        </div>
        <div className="col-span-2">
          <Dropdown
            label={t('widgets.quicklinks.icon_type_label')}
            name={keys.iconType}
            noSetting
            fullWidth
            onChange={setIconType}
            items={[
              { value: 'auto', text: t('widgets.quicklinks.icon_type_auto') },
              { value: 'custom_url', text: t('widgets.quicklinks.icon_type_custom_url') },
              { value: 'custom_upload', text: t('widgets.quicklinks.icon_type_upload') },
              { value: 'emoji', text: t('widgets.quicklinks.icon_type_emoji') },
              { value: 'letter', text: t('widgets.quicklinks.icon_type_letter') },
            ]}
          />
        </div>
        {iconType === 'custom_url' && (
          <div className={span2}>
            <Text
              name={keys.iconUrl}
              fullWidth
              onChange={setIcon}
              placeholder={t('widgets.quicklinks.icon_url_placeholder')}
            />
          </div>
        )}
        {iconType === 'custom_upload' && (
          <div className={span2}>
            <input type="file" accept="image/*" onChange={upload} className="py-2.5" />
            {preview && (
              <img
                src={preview}
                alt={t('common.alt_text.preview')}
                className="mt-2 size-10 rounded-[4px]"
              />
            )}
            {uploadError && (
              <span className="mt-1 block pl-[5px] text-[30px] text-[#e74c3c]">{uploadError}</span>
            )}
          </div>
        )}
        {iconType === 'emoji' && (
          <div className={span2}>
            <Text name={keys.emoji} fullWidth onChange={setIcon} placeholder="" />
          </div>
        )}
      </div>
      <div className={addModalFooter}>
        <span className="pl-[5px] text-[16px] text-[#e74c3c]">
          {iconError} {urlError}
        </span>
        <Button
          type="settings"
          onClick={submit}
          icon={<MdAddLink />}
          label={
            edit ? t('modals.main.settings.sections.quicklinks.edit') : t('widgets.quicklinks.add')
          }
        />
      </div>
    </div>
  );
}

export default AddModal;
