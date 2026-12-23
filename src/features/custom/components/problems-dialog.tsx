import type { Problem } from '@mue/widget-kit/recipe';
import { cn } from 'cn';

import { modalFooter, smallModal, subtitleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';

export function ProblemList({ problems }: { problems: Problem[] }) {
  return (
    <ul className="m-0 flex max-h-[40vh] list-none flex-col gap-2.5 overflow-y-auto p-0 text-[14px]">
      {problems.map(({ path, message }, index) => (
        <li key={index} className="rounded-[10px] bg-muted px-3 py-2.5">
          {path && (
            <code className="mb-0.5 block text-[12px] text-muted-foreground wrap-anywhere select-text">
              {path}
            </code>
          )}

          <span className="select-text">{message}</span>
        </li>
      ))}
    </ul>
  );
}

type Props = { name: string; problems: Problem[]; onClose: () => void };

export function ProblemsDialog({ name, problems, onClose }: Props) {
  const t = useT();

  return (
    <div className={cn(smallModal, 'w-[460px]')}>
      <ModalHeader
        title={name ? t('custom.problems.title', { name }) : t('custom.problems.title_unnamed')}
        onClose={onClose}
      />

      <span className={subtitleStyle}>{t('custom.problems.description')}</span>
      <ProblemList problems={problems} />

      <div className={modalFooter}>
        <Button onClick={onClose} label={t('common.actions.close')} />
      </div>
    </div>
  );
}
