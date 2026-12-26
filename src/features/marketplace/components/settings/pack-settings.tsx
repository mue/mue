import { cn } from 'cn';
import { CompassIcon, PackageOpenIcon, RefreshCwIcon, TriangleAlertIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { emptyItems } from '@/components/classes';
import { Switch } from '@/components/settings/controls/switch';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';

import { setPackEnabled } from '@/features/marketplace/api/install/pack-enabled';
import { PackTile } from '@/features/marketplace/components/packs/pack-icon';
import { PackField } from '@/features/marketplace/components/settings/pack-field';
import { UnsplashSources } from '@/features/marketplace/components/settings/unsplash-sources';
import { usePackValues } from '@/features/marketplace/hooks/use-pack-values';
import {
  findPack,
  isPackEnabled,
  packId,
  packName,
  useLibrary,
} from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';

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

  const { values, save, refresh, refreshing } = usePackValues(packId(pack));

  const unsplash = pack.api_provider === 'unsplash';

  const fields = (pack.settings_schema ?? []).filter(({ key }) => {
    return !unsplash || key !== 'collections';
  });

  const missing = fields.filter((field) => field.required && !values[field.key]);
  const ready = missing.length === 0;

  return (
    <>
      <Header title={packName(pack)} />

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

              if (value && !enabled) {
                void setPackEnabled(pack, true);
              }
            }}
          />
        )}

        {fields.map((field) => (
          <PackField
            key={field.key}
            field={field}
            stored={values[field.key]}
            onChange={(value) => save(field.key, value, { instant: field.type !== 'text' })}
          />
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
