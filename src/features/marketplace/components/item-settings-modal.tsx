import { Field } from '@mue/ui/field';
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

import { closeButton, field as fieldStyle, titleStyle } from '@/components/classes';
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
import { PackIcon } from '@/features/marketplace/components/pack-icon';
import { getLibrary, updateLibrary, type PackSettings } from '@/features/marketplace/library';
import type { MarketplaceItem, SettingsField } from '@/features/marketplace/types';

type Props = { pack: MarketplaceItem; isOpen: boolean; onClose: () => void; isEnabled: boolean };
type Category = { name: string; count?: number };

const instant = ['dropdown', 'switch', 'slider', 'chipselect'];
const divider = 'border-border';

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

    switch (field.type) {
      case 'dropdown':
        return (
          <Dropdown
            label={field.label}
            fullWidth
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
          <input
            type={field.secure ? 'password' : 'text'}
            aria-label={field.label}
            value={String(value ?? '')}
            onChange={(event) => change(field, event.target.value)}
            placeholder={field.placeholder || ''}
            className={fieldStyle}
          />
        );
      case 'switch':
        return (
          <Switch
            value={String(value) === 'true'}
            label={field.label}
            onChange={(next) => change(field, next)}
          />
        );
      case 'slider':
        return (
          <Slider
            title={field.label}
            value={Number(value ?? field.min ?? 0)}
            min={Number(field.min) || 0}
            max={Number(field.max) || 100}
            step={Number(field.step) || 1}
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
      className="max-h-[80vh] w-[90%] max-w-[520px] overflow-y-auto! bg-background text-foreground"
      overlayClassName="bg-black/70!"
    >
      <div
        className={cn(
          'flex items-center justify-between border-0 border-b border-solid p-5',
          divider,
        )}
      >
        <div className="flex items-center gap-4">
          <div
            className={cn(
              'grid size-14 shrink-0 place-items-center rounded-(--radius-panel)',
              !pack.colour && 'bg-muted',
            )}
            style={pack.colour ? { backgroundColor: pack.colour } : undefined}
          >
            <PackIcon item={pack} className="size-9 rounded-[8px] text-[13px]" />
          </div>

          <div className="flex flex-col gap-1">
            <h2 className={cn(titleStyle, 'm-0! text-[18px]!')}>{title}</h2>

            <span className="flex flex-wrap items-center gap-2 text-[14px] text-muted-foreground">
              {pack.author && t('marketplace.by', { author: pack.author })}

              {pack.version && (
                <span className="rounded-[4px] bg-muted px-2 py-0.5 text-[12px] font-medium">
                  v{pack.version}
                </span>
              )}

              <span
                className={cn(
                  'flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[12px] font-medium [&_svg]:text-[14px]',
                  isEnabled
                    ? 'bg-success/15 text-foreground [&_svg]:text-success'
                    : 'bg-muted text-muted-foreground',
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
          className={closeButton}
        >
          <XIcon />
        </button>
      </div>

      <div className="flex flex-col gap-5 p-5">
        {!ready && (
          <div className="flex items-center gap-2 rounded-(--radius-control) bg-destructive/10 px-4 py-3 text-[14px] text-destructive ring-1 ring-destructive/30 [&_svg]:shrink-0 [&_svg]:text-[20px]">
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
            <Field key={field.key} label={field.label} hint={field.help_text}>
              {render(field)}
            </Field>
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
