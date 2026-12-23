import {
  ClipboardListIcon,
  LayoutGridIcon,
  ListChecksIcon,
  MaximizeIcon,
  MoveIcon,
  RefreshCwIcon,
} from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { Dropdown } from '@/components/settings/controls/dropdown';
import { Switch } from '@/components/settings/controls/switch';
import { Group } from '@/components/settings/group';
import { Header } from '@/components/settings/header';
import { ReportButton } from '@/components/settings/report-button';
import { Row, SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';

import { AppsOptions } from '@/features/navbar/options/apps-options';
import { NavbarPreview } from '@/features/navbar/options/navbar-preview';
import { editorPath } from '@/features/widgets/editor/route';

export function NavbarOptions() {
  const t = useT();
  const maximise = useSetting('navbar.maximise');
  const notes = useSetting('navbar.notes.enabled');
  const todo = useSetting('navbar.todo.enabled');
  const apps = useSetting('navbar.apps.enabled');
  const refresh = useSetting('navbar.refresh');

  const title = t('navbar.settings.title');
  const background = t('background.settings.title');
  const quote = t('quote.settings.title');
  const refreshTitle = t('navbar.settings.refresh.title');

  const icons = [
    maximise && <MaximizeIcon key="maximise" />,
    notes && <ClipboardListIcon key="notes" />,
    todo && <ListChecksIcon key="todo" />,
    apps && <LayoutGridIcon key="apps" />,
    refresh && <RefreshCwIcon key="refresh" />,
  ].filter(Boolean);

  return (
    <>
      <Header title={title}>
        <ReportButton title={title} />

        <Button
          onClick={() => navigate(editorPath('navbar'))}
          icon={<MoveIcon />}
          label={t('widgets.editor.title')}
        />
      </Header>

      <NavbarPreview icons={icons} />

      <Group title={t('navbar.settings.widgets')}>
        <SwitchRow
          name="navbar.maximise"
          icon={<MaximizeIcon />}
          title={t('navbar.widget.maximise')}
        />

        <SwitchRow
          name="navbar.notes.enabled"
          icon={<ClipboardListIcon />}
          title={t('navbar.settings.notes')}
        />

        <SwitchRow
          name="navbar.todo.enabled"
          icon={<ListChecksIcon />}
          title={t('navbar.widget.todo.title')}
        />

        <SwitchRow
          name="navbar.apps.enabled"
          icon={<LayoutGridIcon />}
          title={t('navbar.widget.apps.title')}
          description={t('navbar.settings.apps.description')}
        />

        <Row
          icon={<RefreshCwIcon />}
          title={refreshTitle}
          description={t('navbar.settings.refresh.description')}
        >
          {refresh && (
            <Dropdown
              label={refreshTitle}
              name="navbar.refreshOption"
              items={[
                { value: 'page', text: t('navbar.settings.refresh.options.page') },
                { value: 'background', text: background },
                { value: 'quote', text: quote },
                { value: 'quotebackground', text: `${quote} + ${background}` },
              ]}
            />
          )}

          <Switch name="navbar.refresh" label={refreshTitle} />
        </Row>
      </Group>

      {apps && <AppsOptions />}

      <Group>
        <SwitchRow name="navbar.hover" title={t('navbar.settings.hover')} />
      </Group>
    </>
  );
}
