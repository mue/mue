import { CopyPlusIcon, MoveIcon, Trash2Icon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import { Header } from '@/components/settings/header';
import { ReportButton } from '@/components/settings/report-button';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { useWidgetScope } from '@/lib/settings';

import { duplicateWidget } from '@/features/widgets/api/items';
import { editorPath } from '@/features/widgets/editor/route';
import { useWidgetActions } from '@/features/widgets/hooks';
import { useWidgetNames } from '@/features/widgets/widget-types';

export function WidgetHeader() {
  const t = useT();
  const id = useWidgetScope() ?? '';
  const nameOf = useWidgetNames();
  const { remove } = useWidgetActions();

  const duplicate = () => {
    const copy = duplicateWidget(id);

    if (copy) {
      navigate(`/settings/widgets/${copy}`);
    }
  };

  return (
    <div className="contents in-data-compact:hidden">
      <Header title={nameOf(id)}>
        <ReportButton title={nameOf(id)} />

        <Button
          type="icon"
          onClick={duplicate}
          icon={<CopyPlusIcon />}
          tooltipTitle={t('widgets.settings.duplicate')}
        />

        <Button
          type="icon"
          onClick={() => remove(id)}
          icon={<Trash2Icon />}
          tooltipTitle={t('common.actions.remove')}
        />

        <Button
          onClick={() => navigate(editorPath(id))}
          icon={<MoveIcon />}
          label={t('widgets.editor.title')}
        />
      </Header>
    </div>
  );
}
