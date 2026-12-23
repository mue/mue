import { useEffect, useRef, useState } from 'react';
import { MdCancel, MdCheckCircle, MdClose, MdRefresh, MdWarning } from 'react-icons/md';
import Modal from 'react-modal';
import placeholderIcon from '@/assets/icons/marketplace-placeholder.png';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { ChipSelect } from '@/components/settings/controls/chip-select';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Slider } from '@/components/settings/controls/slider';
import { Switch } from '@/components/settings/controls/switch';
import { API_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import type { MarketplaceItem, SettingsField } from '@/features/marketplace/types';
import { getRawSetting, setRawSetting } from '@/lib/settings';

type Props = { pack: MarketplaceItem; isOpen: boolean; onClose: () => void; isEnabled: boolean };
type Values = Record<string, unknown>;

const settingsKey = (id?: string) => `photopack_settings_${id}`;
const instant = ['dropdown', 'switch', 'slider', 'chipselect'];
const divider = 'border-black/10 dark:border-white/10';

const markReady = (id: string | undefined, ready: boolean) => {
  const list: (string | undefined)[] = JSON.parse(getRawSetting('api_packs_ready') || '[]');
  const listed = list.includes(id);
  if (ready && !listed) setRawSetting('api_packs_ready', JSON.stringify([...list, id]));
  if (!ready && listed) {
    setRawSetting('api_packs_ready', JSON.stringify(list.filter((entry) => entry !== id)));
  }
};

export function ItemSettingsModal({ pack, isOpen, onClose, isEnabled }: Props) {
  const t = useT();
  const fields = pack.settings_schema ?? [];
  const [values, setValues] = useState<Values>(() =>
    JSON.parse(getRawSetting(settingsKey(pack.id)) || '{}'),
  );
  const [categories, setCategories] = useState<Record<string, { name: string }[]>>({});
  const [refreshing, setRefreshing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const missing = fields.filter((field) => field.required && !values[field.key]);
  const ready = missing.length === 0;

  useEffect(() => {
    if (fields.length) markReady(pack.id, ready);
  }, [pack.id, fields.length, ready]);

  useEffect(() => {
    const controller = new AbortController();
    (pack.settings_schema ?? [])
      .filter((field) => field.dynamic && field.options_source === 'api:categories')
      .forEach(async (field) => {
        try {
          const response = await fetch(`${API_URL}/images/categories`, {
            signal: controller.signal,
          });
          const list = await response.json();
          setCategories((current) => ({ ...current, [field.key]: list }));
        } catch (error) {
          if (!controller.signal.aborted) console.error('Failed to load categories:', error);
        }
      });
    return () => controller.abort();
  }, [pack.settings_schema]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const refresh = async () => {
    setRefreshing(true);
    await refreshAPIPackCache(pack.id ?? pack.name);
    setRefreshing(false);
  };

  const change = (field: SettingsField, value: unknown) => {
    const next = { ...values, [field.key]: field.secure ? btoa(String(value)) : value };
    setValues(next);
    setRawSetting(settingsKey(pack.id), JSON.stringify(next));

    const cache = JSON.parse(getRawSetting('api_pack_cache') || '{}');
    if (pack.id && cache[pack.id]) {
      delete cache[pack.id];
      setRawSetting('api_pack_cache', JSON.stringify(cache));
    }

    clearTimeout(timer.current);
    if (instant.includes(field.type)) refresh();
    else timer.current = setTimeout(refresh, 500);
  };

  const render = (field: SettingsField) => {
    const stored = values[field.key];
    const value = field.secure && stored ? atob(String(stored)) : (stored ?? field.default);
    const name = `${pack.id}_${field.key}`;

    switch (field.type) {
      case 'dropdown':
        return (
          <Dropdown
            label={field.label}
            name={name}
            items={(field.options ?? []).map((option) => ({
              value: option.value,
              text: option.label,
            }))}
            onChange={(next) => change(field, next)}
          />
        );
      case 'chipselect':
        return (
          <ChipSelect
            label={field.label}
            name={name}
            options={
              field.dynamic
                ? (categories[field.key] ?? [])
                : ((field.options ?? []) as unknown as { name: string }[])
            }
            onChange={(next) => change(field, next)}
          />
        );
      case 'text':
        return (
          <div className="flex flex-col gap-2">
            <label
              htmlFor={name}
              className="text-[0.75rem] font-semibold tracking-[0.5px] text-black/50 uppercase dark:text-white/50"
            >
              {field.label}
            </label>
            <input
              id={name}
              type={field.secure ? 'password' : 'text'}
              value={String(value ?? '')}
              onChange={(event) => change(field, event.target.value)}
              placeholder={field.placeholder || ''}
              className="h-14 rounded-[12px] border border-solid border-modal-active bg-modal px-4 py-0 text-[1rem] text-glass-foreground transition duration-200 placeholder:text-glass-muted hover:border-glass-foreground focus:border-glass-foreground"
            />
            {field.help_text && (
              <p className="m-0 text-[0.7rem] leading-[1.4] text-black/50 dark:text-white/40">
                {field.help_text}
              </p>
            )}
          </div>
        );
      case 'switch':
        return <Switch name={name} text={field.label} onChange={(next) => change(field, next)} />;
      case 'slider':
        return (
          <Slider
            title={field.label}
            name={name}
            min={field.min || 0}
            max={field.max || 100}
            step={field.step || 1}
            onChange={(next) => change(field, next)}
          />
        );
      default:
        return null;
    }
  };

  const title = pack.display_name || pack.name;

  return (
    <Modal
      closeTimeoutMS={300}
      onRequestClose={onClose}
      isOpen={isOpen}
      className="Modal max-h-[80vh] w-[90%] max-w-[600px] overflow-y-auto! rounded-[12px]! bg-white! p-0 text-black! dark:bg-[#1a1a1a]! dark:text-white!"
      overlayClassName="Overlay bg-black/70!"
      ariaHideApp={false}
    >
      <div
        className={cn(
          'flex items-center justify-between border-0 border-b border-solid p-6',
          divider,
        )}
      >
        <div className="flex items-center gap-4">
          {pack.icon_url ? (
            <img
              className="size-14 rounded-[12px] object-cover"
              alt={t('common.alt_text.logo')}
              draggable={false}
              src={getProxiedImageUrl(pack.icon_url)}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = placeholderIcon;
              }}
            />
          ) : (
            <div className="flex size-14 items-center justify-center rounded-[12px] bg-[linear-gradient(135deg,#ff5c25_0%,#ff8a25_100%)] text-[20px] font-semibold text-white">
              {title.substring(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-[20px] font-semibold">{title}</h2>
            <span className="flex flex-wrap items-center gap-2 text-[14px] text-black/60 dark:text-white/60">
              {pack.author && t('modals.main.marketplace.by', { author: pack.author })}
              {pack.version && (
                <span className="rounded-[4px] bg-black/5 px-2 py-0.5 text-[12px] font-medium dark:bg-white/10">
                  v{pack.version}
                </span>
              )}
              <span
                className={cn(
                  'flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[12px] font-medium [&_svg]:text-[14px]',
                  isEnabled
                    ? 'bg-[rgb(76_175_80/20%)] text-[#4caf50]'
                    : 'bg-[rgb(158_158_158/20%)] text-[#9e9e9e]',
                )}
              >
                {isEnabled ? <MdCheckCircle /> : <MdCancel />}
                {isEnabled
                  ? t('modals.main.settings.sections.background.photo_pack_settings.enabled')
                  : t('modals.main.settings.sections.background.photo_pack_settings.disabled')}
              </span>
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.actions.close')}
          className="flex cursor-pointer items-center justify-center rounded-[8px] border-0 bg-transparent p-2 text-[24px] text-inherit transition-[background] duration-200 hover:bg-black/5 dark:hover:bg-white/10"
        >
          <MdClose />
        </button>
      </div>
      <div className="flex flex-col gap-5 p-6">
        {!ready && (
          <div className="flex items-center gap-2 rounded-[8px] border border-solid border-[rgb(244_67_54/30%)] bg-[rgb(244_67_54/10%)] px-4 py-3 text-[14px] text-[#f44336] [&_svg]:shrink-0 [&_svg]:text-[20px]">
            <MdWarning />
            <span>
              {t('modals.main.settings.sections.background.photo_pack_settings.incomplete', {
                fields: missing
                  .map((field) =>
                    t('modals.main.settings.sections.background.photo_pack_settings.required', {
                      field: field.label,
                    }),
                  )
                  .join(', '),
              })}
            </span>
          </div>
        )}
        <div className="flex flex-col gap-4">
          {fields.map((field) => (
            <div key={field.key} className="w-full">
              {render(field)}
            </div>
          ))}
        </div>
        <div className={cn('flex justify-end border-0 border-t border-solid pt-4', divider)}>
          <Button
            onClick={refresh}
            icon={<MdRefresh />}
            label={t('modals.main.settings.sections.background.photo_pack_settings.refresh_photos')}
            disabled={refreshing || !ready}
          />
        </div>
      </div>
    </Modal>
  );
}

export default ItemSettingsModal;
