import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';
import { toast } from '@/lib/toast';

import {
  allowSource,
  bookmarkFolders,
  canAskBrowser,
  type LinkSource,
} from '@/features/quicklinks/api/browser/browser-links';

const SOURCES = ['links', 'bookmarks', 'top_sites'] as const;

export function SourceRows() {
  const t = useT();
  const client = useQueryClient();
  const { setSetting } = useSettingActions();
  const source = useSetting('quicklinks.source');

  const [folders, setFolders] = useState<string[]>([]);

  const title = t('quicklinks.settings.source.title');
  const folderTitle = t('quicklinks.settings.source.folder');

  useEffect(() => {
    if (source === 'bookmarks') {
      void bookmarkFolders().then(setFolders);
    }
  }, [source]);

  if (!canAskBrowser()) {
    return null;
  }

  const change = async (next: string) => {
    if (next !== 'links' && !(await allowSource(next as Exclude<LinkSource, 'links'>))) {
      toast(t('quicklinks.settings.bookmark_sync.permission_denied'));
      return;
    }

    setSetting('quicklinks.source', next as LinkSource);
    void client.invalidateQueries({ queryKey: ['browser-links'] });
  };

  return (
    <>
      <Row
        title={title}
        description={source !== 'links' && t(`quicklinks.settings.source.about.${source}`)}
      >
        <Dropdown
          label={title}
          value={source}
          onChange={change}
          items={SOURCES.map((value) => ({
            value,
            text: t(`quicklinks.settings.source.options.${value}`),
          }))}
        />
      </Row>

      {source === 'bookmarks' && (
        <Row title={folderTitle}>
          <Dropdown
            label={folderTitle}
            name="quicklinks.bookmarkFolder"
            searchable
            items={[
              { value: '', text: t('quicklinks.settings.source.bar') },
              ...folders.map((folder) => ({ value: folder, text: folder })),
            ]}
          />
        </Row>
      )}
    </>
  );
}
