import { DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { modalFooter, smallModal } from '@/components/classes';
import { Group } from '@/components/settings/group';
import { SwitchRow } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';

import { formatBytes } from '@/features/background/media/files/image-metadata';
import { exportSettings, type Uploaded } from '@/features/settings/api/files/export';

type Props = { uploaded: Uploaded; onClose: () => void };

export function ExportModal({ uploaded, onClose }: Props) {
  const t = useT();
  const { count, tooBig } = uploaded;

  const [images, setImages] = useState(!tooBig);
  const [busy, setBusy] = useState(false);

  const title = t('settings.advanced.data.backup.export_title');
  const size = formatBytes(uploaded.size);

  const save = async () => {
    setBusy(true);

    try {
      await exportSettings({ images });
      onClose();
    } catch (error) {
      console.error('Failed to export:', error);
      toast(t('toasts.error'));
      setBusy(false);
    }
  };

  return (
    <div className={smallModal}>
      <ModalHeader title={title} onClose={onClose} />

      <Group>
        <SwitchRow
          title={t('settings.advanced.data.backup.include')}
          description={
            tooBig
              ? t('settings.advanced.data.backup.too_big', { size })
              : t('settings.advanced.data.backup.include_count', { count, size })
          }
          value={!tooBig}
          onChange={setImages}
          disabled={tooBig || busy}
        />
      </Group>

      <div className={modalFooter}>
        <Button onClick={onClose} label={t('common.actions.cancel')} />

        <Button
          type="primary"
          onClick={save}
          disabled={busy}
          icon={<DownloadIcon />}
          label={t('common.actions.export')}
        />
      </div>
    </div>
  );
}
