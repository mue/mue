import { useState } from 'react';

import { Checkbox } from '@/components/settings/controls/checkbox';
import { Text } from '@/components/settings/controls/text';
import { Action, Content, Row } from '@/components/settings/settings-item';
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
    <div className="flex w-[300px] flex-col gap-2">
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
        className="h-14 rounded-[12px] border border-solid border-modal-active bg-modal px-4 py-0 text-[1rem] text-glass-foreground transition duration-200 outline-none [font-family:inherit] placeholder:text-glass-muted hover:border-glass-foreground focus:border-glass-foreground aria-invalid:border-destructive"
      />

      {invalid && (
        <span role="alert" className="text-[14px] text-destructive">
          {t('quicklinks.widget.url_error')}
        </span>
      )}
    </div>
  );
}

export function EmbedOptions() {
  const t = useT();

  return (
    <>
      <WidgetHeader />

      <Row>
        <Content title={t('embed.settings.url')} subtitle={t('embed.settings.description')} />

        <Action>
          <UrlField />
        </Action>
      </Row>

      <Row final>
        <Content title={t('settings.controls.additional_settings')} />

        <Action>
          <Text title={t('embed.settings.name')} name="embed.name" />
          <Checkbox name="embed.renderAbove" text={t('embed.settings.render_above')} />
        </Action>
      </Row>
    </>
  );
}
