import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';
import { setSetting } from '@/lib/settings';
import { chooseSettings } from '@/lib/settings/sync/state';

export function SyncChoice({ open }: { open: boolean }) {
  const t = useT();

  const title = t('settings.advanced.sync.choice.title');
  const cancel = () => setSetting('app.sync', false);

  return (
    <Modal open={open} onClose={cancel} title={title} className="bg-background">
      <div className="box-border flex w-[480px] max-w-[92vw] flex-col gap-5 p-6">
        <ModalHeader title={title} onClose={cancel} />

        <p className="m-0 text-[15px] leading-normal text-pretty text-muted-foreground">
          {t('settings.advanced.sync.choice.message')}
        </p>

        <div className="flex flex-wrap-reverse justify-end gap-2 max-sm:*:flex-1">
          <Button
            label={t('settings.advanced.sync.choice.local')}
            onClick={() => chooseSettings('local')}
          />

          <Button
            type="primary"
            label={t('settings.advanced.sync.choice.synced')}
            onClick={() => chooseSettings('remote')}
          />
        </div>
      </div>
    </Modal>
  );
}
