import { Input } from '@mue/ui/input';
import { useMutation } from '@tanstack/react-query';
import { useId, useState } from 'react';

import { Text } from '@/components/settings/controls/text';
import { Group } from '@/components/settings/group';
import { Row, SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';
import { isValidUrl } from '@/utils/links/is-valid-url';
import { withProtocol } from '@/utils/links/with-protocol';

import { checkEmbed } from '@/features/widgets/embed/embed-check';
import { WidgetHeader } from '@/features/widgets/options/widget-header';

function UrlField() {
  const t = useT();
  const url = useSetting('embed.url');
  const refused = useSetting('embed.refusedUrl') === url;
  const scope = useWidgetScope();
  const { setSetting } = useSettingActions();
  const check = useMutation({ mutationFn: () => checkEmbed(scope) });

  const errorId = useId();
  const [draft, setDraft] = useState<string | null>(null);

  const typed = draft?.trim() ?? '';
  const invalid = typed !== '' && !isValidUrl(withProtocol(typed));

  const result = check.isError ? 'unknown' : check.data;

  const status = check.isPending
    ? t('embed.settings.checking')
    : refused
      ? t('embed.widget.refused_reason')
      : result === 'works'
        ? t('embed.settings.works')
        : result === 'unknown'
          ? t('embed.settings.unknown')
          : null;

  const commit = () => {
    if (draft === null || invalid) {
      return;
    }

    const next = typed && withProtocol(typed);

    setDraft(null);

    if (next === url) {
      return;
    }

    setSetting('embed.url', next);
    check.reset();

    if (next) {
      check.mutate();
    }
  };

  return (
    <div className="flex w-[260px] max-w-full flex-col gap-1.5">
      <Input
        type="url"
        value={draft ?? url}
        placeholder="https://"
        aria-label={t('embed.settings.url')}
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            commit();
          }
        }}
      />

      {invalid && (
        <span id={errorId} role="alert" className="text-[13px] text-destructive">
          {t('quicklinks.widget.url_error')}
        </span>
      )}

      {url && !invalid && (
        <div className="flex min-h-9 items-center justify-between gap-3 text-[13px] text-muted-foreground">
          <span role="status">{status}</span>

          {!check.isPending && !status && (
            <Button label={t('embed.settings.check')} onClick={() => check.mutate()} />
          )}
        </div>
      )}
    </div>
  );
}

export function EmbedQuick() {
  const t = useT();
  const name = t('embed.settings.name');

  return (
    <>
      <Row title={t('embed.settings.url')}>
        <UrlField />
      </Row>

      <Row title={name}>
        <div className="w-[260px] max-w-full">
          <Text fullWidth label={name} name="embed.name" />
        </div>
      </Row>
    </>
  );
}

export function EmbedOptions() {
  const t = useT();

  return (
    <>
      <WidgetHeader />

      <Group>
        <EmbedQuick />
        <SwitchRow name="embed.renderAbove" title={t('embed.settings.render_above')} />
      </Group>
    </>
  );
}
