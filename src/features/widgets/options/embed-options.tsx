import { cn } from 'cn';
import { useState } from 'react';

import { field } from '@/components/classes';
import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { Row, SwitchRow } from '@/components/settings/row';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';
import { isValidUrl } from '@/utils/is-valid-url';
import { withProtocol } from '@/utils/with-protocol';

import { WidgetHeader } from '@/features/widgets/options/widget-header';

function UrlField() {
  const t = useT();
  const url = useSetting('embed.url');
  const { setSetting } = useSettingActions();

  const [draft, setDraft] = useState<string | null>(null);

  const typed = draft?.trim() ?? '';
  const invalid = typed !== '' && !isValidUrl(withProtocol(typed));

  const commit = () => {
    if (draft === null || invalid) {
      return;
    }

    setSetting('embed.url', typed && withProtocol(typed));
    setDraft(null);
  };

  return (
    <div className="flex w-[300px] max-w-full flex-col gap-1.5">
      <input
        type="url"
        value={draft ?? url}
        placeholder="https://"
        aria-label={t('embed.settings.url')}
        aria-invalid={invalid}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            commit();
          }
        }}
        className={cn(field, 'w-full')}
      />

      {invalid && (
        <span role="alert" className="text-[13px] text-destructive">
          {t('quicklinks.widget.url_error')}
        </span>
      )}
    </div>
  );
}

export function EmbedOptions() {
  const t = useT();
  const name = t('embed.settings.name');

  return (
    <>
      <WidgetHeader />

      <Group>
        <Row title={t('embed.settings.url')} description={t('embed.settings.description')}>
          <UrlField />
        </Row>

        <Row title={name}>
          <Text label={name} name="embed.name" />
        </Row>

        <SwitchRow name="embed.renderAbove" title={t('embed.settings.render_above')} />
      </Group>
    </>
  );
}
