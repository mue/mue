import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { CompassIcon, PackageOpenIcon, RefreshCwIcon, TriangleAlertIcon } from 'lucide-react';
import { useState } from 'react';
import { useDebouncedCallback } from 'use-debounce';
import { navigate } from 'wouter/use-hash-location';

import { emptyItems, field as fieldStyle } from '@/components/classes';
import { ChipSelect } from '@/components/settings/controls/chip-select';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Slider } from '@/components/settings/controls/slider';
import { Switch } from '@/components/settings/controls/switch';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { API_URL } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { fetchJSON } from '@/lib/query';

import { forgetAPIPack, refreshAPIPackCache } from '@/features/background/api/packs/photo-pack-api';
import { setPackEnabled } from '@/features/marketplace/api/install/pack-enabled';
import { PackTile } from '@/features/marketplace/components/packs/pack-icon';
import { UnsplashSources } from '@/features/marketplace/components/packs/unsplash-sources';
import {
  findPack,
  getLibrary,
  isPackEnabled,
  packId,
  packName,
  updateLibrary,
  useLibrary,
  type PackSettings as Values,
} from '@/features/marketplace/library';
import type { MarketplaceItem, SettingsField } from '@/features/marketplace/types';

type Category = { name: string; count?: number };

const INSTANT = ['dropdown', 'switch', 'slider', 'chipselect'];

export function PackSettings({ id }: { id: string }) {
  const t = useT();
  const pack = useLibrary((library) => findPack(id, library));

  if (!pack) {
    return (
      <>
        <Header title={t('marketplace.pack_settings.title')} />

        <EmptyState
          className={emptyItems}
          icon={<PackageOpenIcon />}
          title={t('marketplace.pack_settings.missing.title')}
          description={t('marketplace.pack_settings.missing.description')}
        >
          <Button
            onClick={() => navigate(`/discover/item/${encodeURIComponent(id)}`)}
            icon={<CompassIcon />}
            label={t('marketplace.pack_settings.missing.find')}
          />
        </EmptyState>
      </>
    );
  }

  return <Settings key={packId(pack)} pack={pack} />;
}

function Settings({ pack }: { pack: MarketplaceItem }) {
  const t = useT();
  const enabled = useLibrary((library) => isPackEnabled(pack, library));

  const id = packId(pack);
  const name = packName(pack);
  const unsplash = pack.api_provider === 'unsplash';

  const fields = (pack.settings_schema ?? []).filter(({ key }) => {
    return !unsplash || key !== 'collections';
  });

  const [values, setValues] = useState<Values>(() => getLibrary().packSettings[id] ?? {});
  const [refreshing, setRefreshing] = useState(false);

  const needsCategories = fields.some(
    (field) => field.dynamic && field.options_source === 'api:categories',
  );

  const { data: categories = [] } = useQuery({
    queryKey: ['images', 'categories'],
    queryFn: ({ signal }) => fetchJSON<Category[]>(`${API_URL}/images/categories`, { signal }),
    enabled: needsCategories,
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

  const save = (key: string, value: string) => {
    const next = { ...values, [key]: value };

    setValues(next);
    updateLibrary({ packSettings: { ...getLibrary().packSettings, [id]: next } });
    forgetAPIPack(id);

    refreshLater.cancel();
  };

  const change = (field: SettingsField, value: unknown) => {
    save(field.key, field.secure ? btoa(String(value)) : String(value));

    if (INSTANT.includes(field.type)) {
      void refresh();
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
            value={String(value ?? '')}
            default={field.default === undefined ? undefined : String(field.default)}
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
            className={cn(fieldStyle, 'w-[260px] max-w-full')}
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

  return (
    <>
      <Header title={name} />

      <Group>
        <Row
          title={t('marketplace.pack_settings.use')}
          description={pack.author && t('marketplace.by', { author: pack.author })}
          picture={<PackTile item={pack} dimmed={!enabled} />}
        >
          <Switch
            label={t('marketplace.pack_settings.use')}
            value={enabled}
            onChange={(next) => void setPackEnabled(pack, next)}
          />
        </Row>
      </Group>

      <Group>
        {!ready && (
          <div
            role="status"
            className="flex items-center gap-3 px-4 py-3 text-[13px] text-foreground [&_svg]:shrink-0 [&_svg]:text-[18px] [&_svg]:text-brand-ink"
          >
            <TriangleAlertIcon />

            {t('background.settings.photo_pack.incomplete', {
              fields: missing.map(({ label }) => label).join(', '),
            })}
          </div>
        )}

        {unsplash && (
          <UnsplashSources
            topics={values.topics}
            collections={values.collections}
            onChange={(key, value) => {
              save(key, value);
              refreshLater();

              if (value && !enabled) {
                void setPackEnabled(pack, true);
              }
            }}
          />
        )}

        {fields.map((field) => (
          <Row
            key={field.key}
            title={field.label}
            description={field.type === 'text' && field.help_text}
            stacked={field.type === 'chipselect'}
          >
            {render(field)}
          </Row>
        ))}

        {pack.api_enabled && (
          <Row title={t('background.settings.photo_pack.refresh_photos')}>
            <Button
              onClick={refresh}
              icon={<RefreshCwIcon className={cn(refreshing && 'animate-spin')} />}
              label={t('background.settings.photo_pack.refresh')}
              disabled={refreshing || !ready}
            />
          </Row>
        )}
      </Group>
    </>
  );
}
