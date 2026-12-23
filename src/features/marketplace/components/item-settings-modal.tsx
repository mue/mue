import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import {
  CircleCheckIcon,
  CircleXIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react';
import { useState } from 'react';
import { useDebouncedCallback } from 'use-debounce';

import placeholderIcon from '@/assets/icons/marketplace-placeholder.png';
import { ChipSelect } from '@/components/settings/controls/chip-select';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Slider } from '@/components/settings/controls/slider';
import { Switch } from '@/components/settings/controls/switch';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { API_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';

import { forgetAPIPack, refreshAPIPackCache } from '@/features/background/api/photo-pack-api';
import { getProxiedImageUrl } from '@/features/marketplace/api/image-proxy';
import { getLibrary, updateLibrary, type PackSettings } from '@/features/marketplace/library';
import type { MarketplaceItem, SettingsField } from '@/features/marketplace/types';

type Props = { pack: MarketplaceItem; isOpen: boolean; onClose: () => void; isEnabled: boolean };
type Category = { name: string; count?: number };

const instant = ['dropdown', 'switch', 'slider', 'chipselect'];
const divider = 'border-black/10 dark:border-white/10';

export function ItemSettingsModal({ pack, isOpen, onClose, isEnabled }: Props) {
  const t = useT();

  const fields = pack.settings_schema ?? [];
  const id = pack.id ?? pack.name;

  const [values, setValues] = useState<PackSettings>(() => getLibrary().packSettings[id] ?? {});
  const [refreshing, setRefreshing] = useState(false);

  const needsCategories = fields.some(
    (field) => field.dynamic && field.options_source === 'api:categories',
  );

  const { data: categories = [] } = useQuery({
    queryKey: ['images', 'categories'],
    queryFn: ({ signal }) => fetchJSON<Category[]>(`${API_URL}/images/categories`, { signal }),
    enabled: isOpen && needsCategories,
    staleTime: 60 * 60 * 1000,
  });

  const missing = fields.filter((field) => field.required && !values[field.key]);
  const ready = missing.length === 0;

  const refresh = async () => {
    setRefreshing(true);
    await refreshAPIPackCache(id);
    setRefreshing(false);
  };

  const refreshLater = useDebouncedCallback(refresh, 500);

  const change = (field: SettingsField, value: unknown) => {
    const next = { ...values, [field.key]: field.secure ? btoa(String(value)) : String(value) };

    setValues(next);
    updateLibrary({ packSettings: { ...getLibrary().packSettings, [id]: next } });
    forgetAPIPack(id);

    refreshLater.cancel();

    if (instant.includes(field.type)) {
      refresh();
    } else {
      refreshLater();
    }
  };

  const render = (field: SettingsField) => {
    const stored = values[field.key];
    const value = field.secure && stored ? atob(stored) : (stored ?? field.default);
    const name = `${id}_${field.key}`;

    switch (field.type) {
      case 'dropdown':
        return (
          <Dropdown
            label={field.label}
            value={String(value ?? '')}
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
            value={value ? String(value).split(',') : []}
            options={field.dynamic ? categories : ((field.options ?? []) as unknown as Category[])}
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
        return (
          <Switch
            value={String(value) === 'true'}
            text={field.label}
            onChange={(next) => change(field, next)}
          />
        );
      case 'slider':
        return (
          <Slider
            title={field.label}
            value={Number(value ?? field.min ?? 0)}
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
      open={isOpen}
      onClose={onClose}
      title={pack.display_name || pack.name}
      className="max-h-[80vh] w-[90%] max-w-[600px] overflow-y-auto! rounded-[12px]! bg-white! p-0 text-black! dark:bg-[#1a1a1a]! dark:text-white!"
      overlayClassName="bg-black/70!"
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
              {pack.author && t('marketplace.by', { author: pack.author })}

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
                {isEnabled ? <CircleCheckIcon /> : <CircleXIcon />}

                {isEnabled
                  ? t('background.settings.photo_pack.enabled')
                  : t('background.settings.photo_pack.disabled')}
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
          <XIcon />
        </button>
      </div>

      <div className="flex flex-col gap-5 p-6">
        {!ready && (
          <div className="flex items-center gap-2 rounded-[8px] border border-solid border-[rgb(244_67_54/30%)] bg-[rgb(244_67_54/10%)] px-4 py-3 text-[14px] text-[#f44336] [&_svg]:shrink-0 [&_svg]:text-[20px]">
            <TriangleAlertIcon />

            <span>
              {t('background.settings.photo_pack.incomplete', {
                fields: missing
                  .map((field) =>
                    t('background.settings.photo_pack.required', {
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
            icon={<RefreshCwIcon />}
            label={t('background.settings.photo_pack.refresh_photos')}
            disabled={refreshing || !ready}
          />
        </div>
      </div>
    </Modal>
  );
}
