import { useMutation } from '@tanstack/react-query';
import { cn } from 'cn';
import { PlusIcon, RssIcon, Trash2Icon } from 'lucide-react';
import { type FormEvent, useState } from 'react';

import { field } from '@/components/classes';
import { Slider } from '@/components/settings/controls/slider';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { PageRow } from '@/components/settings/page-row';
import { PreferencesWrapper, ZoomRow } from '@/components/settings/preferences-wrapper';
import { Row, SwitchRow } from '@/components/settings/row';
import { WidgetAppearance } from '@/components/settings/widget-appearance';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { getSetting, useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';
import { withProtocol } from '@/utils/links/with-protocol';

import { FeedError, fetchFeed, storeFeed } from '@/features/news/api/feeds';
import type { NewsFeed } from '@/features/news/settings';
import { NEWS_SOURCES, siteOf } from '@/features/news/sources';
import type { SectionProps } from '@/features/settings/settings';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

const suggestion =
  'flex min-h-9 cursor-pointer items-center gap-2 rounded-(--radius-control) border-0 bg-card px-3 text-[13px] font-medium text-foreground transition-colors duration-150 [font-family:inherit] ring-1 ring-border hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring';

type FeedRowProps = { feed: NewsFeed; onRename: (title: string) => void; onRemove: () => void };

function FeedRow({ feed, onRename, onRemove }: FeedRowProps) {
  const t = useT();
  const site = siteOf(feed.url);

  return (
    <div className="flex min-h-13 items-center gap-2 px-3 py-2">
      <input
        type="text"
        value={feed.title}
        placeholder={site}
        aria-label={t('news.settings.sources.name', { site })}
        onChange={(event) => onRename(event.target.value)}
        className={cn(field, 'min-w-0 flex-1')}
      />

      <span
        title={feed.url}
        className="w-40 shrink-0 truncate text-[13px] text-muted-foreground in-data-compact:hidden max-md:hidden"
      >
        {site}
      </span>

      <Button
        type="icon"
        onClick={onRemove}
        icon={<Trash2Icon />}
        tooltipTitle={t('common.actions.remove')}
      />
    </div>
  );
}

function AddFeed({ onAdd }: { onAdd: (feed: NewsFeed) => void }) {
  const t = useT();
  const [address, setAddress] = useState('');

  const offline = useOffline();

  const check = useMutation({
    networkMode: 'always',
    mutationFn: () => fetchFeed(withProtocol(address.trim())),
    onSuccess: ({ url, title, stories }) => {
      storeFeed(url, stories);
      onAdd({ url, title });
      setAddress('');
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (address.trim() && !check.isPending) {
      check.mutate();
    }
  };

  const label = t('news.settings.add.title');

  const missing =
    check.error instanceof FeedError && ['not_a_feed', 'address'].includes(check.error.reason);

  return (
    <Row stacked title={label} description={t('news.settings.add.description')} inactive={offline}>
      <form onSubmit={submit} className="flex gap-2">
        <input
          type="text"
          inputMode="url"
          value={address}
          aria-label={label}
          aria-invalid={check.isError}
          placeholder="https://"
          onChange={(event) => {
            setAddress(event.target.value);
            check.reset();
          }}
          className={cn(field, 'min-w-0 flex-1')}
        />

        <Button
          onClick={() => address.trim() && check.mutate()}
          disabled={check.isPending || !address.trim()}
          label={check.isPending ? t('news.settings.add.checking') : t('common.actions.add')}
        />
      </form>

      {check.isError && (
        <span role="alert" className="text-[13px] text-destructive">
          {missing ? t('news.settings.add.not_found') : t('news.settings.add.unreachable')}
        </span>
      )}
    </Row>
  );
}

function Sources({ titled = true }: { titled?: boolean }) {
  const t = useT();
  const scope = useWidgetScope();
  const feeds = useSetting('news.feeds');
  const { setSetting } = useSettingActions();

  const suggestions = NEWS_SOURCES.filter(({ url }) => !feeds.some((feed) => feed.url === url));

  const save = (next: NewsFeed[]) => setSetting('news.feeds', next);
  const remove = (url: string) => save(feeds.filter((feed) => feed.url !== url));

  const rename = (url: string, title: string) => {
    save(feeds.map((feed) => (feed.url === url ? { ...feed, title } : feed)));
  };

  const add = (feed: NewsFeed) => {
    const current = getSetting('news.feeds', scope);

    if (!current.some(({ url }) => url === feed.url)) {
      save([...current, feed]);
    }
  };

  return (
    <Group title={titled && t('news.settings.sources.title')}>
      {feeds.map((feed) => (
        <FeedRow
          key={feed.url}
          feed={feed}
          onRename={(title) => rename(feed.url, title)}
          onRemove={() => remove(feed.url)}
        />
      ))}

      {feeds.length === 0 && <EmptyState icon={<RssIcon />} title={t('news.widget.no_sources')} />}

      <AddFeed onAdd={add} />

      {suggestions.length > 0 && (
        <Row stacked title={t('news.settings.sources.suggested')}>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {suggestions.map(({ url, title }) => (
              <li key={url}>
                <button type="button" onClick={() => add({ url, title })} className={suggestion}>
                  <PlusIcon className="shrink-0 text-[15px] text-muted-foreground" />
                  {title}
                </button>
              </li>
            ))}
          </ul>
        </Row>
      )}
    </Group>
  );
}

function CountRow() {
  const t = useT();
  const countTitle = t('news.settings.count');

  return (
    <Row title={countTitle} reset="news.count">
      <Slider title={countTitle} name="news.count" min={1} max={12} />
    </Row>
  );
}

export function NewsQuick({ onSubSectionChange, sectionName }: SectionProps) {
  const t = useT();
  const feeds = useSetting('news.feeds');

  return (
    <>
      <PageRow
        title={t('news.settings.sources.title')}
        value={feeds.length}
        onClick={() => onSubSectionChange('sources', sectionName)}
      />

      <CountRow />
      <SwitchRow name="news.images" title={t('news.settings.images.title')} />
    </>
  );
}

export function NewsOptions({ currentSubSection }: SectionProps) {
  const t = useT();
  const name = t('embed.settings.name');

  if (currentSubSection === 'sources') {
    return (
      <>
        <Header title={t('news.settings.sources.title')} />
        <Sources titled={false} />
      </>
    );
  }

  return (
    <>
      <WidgetHeader />

      <PreferencesWrapper setting="news.enabled">
        <Sources />

        <Group title={t('common.appearance.title')}>
          <Row title={name}>
            <Text label={name} name="news.name" placeholder={t('news.settings.title')} />
          </Row>

          <CountRow />

          <SwitchRow
            name="news.images"
            title={t('news.settings.images.title')}
            description={t('news.settings.images.description')}
          />

          <ZoomRow name="news.zoom" />
        </Group>

        <WidgetAppearance widget="news" />
      </PreferencesWrapper>
    </>
  );
}
