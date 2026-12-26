import { Button as UIButton, IconButton } from '@mue/ui/button';
import { Menu } from '@mue/ui/menu';
import { cn } from 'cn';
import {
  EllipsisIcon,
  LinkIcon,
  PackagePlusIcon,
  PlusIcon,
  RefreshCwIcon,
  Share2Icon,
  Trash2Icon,
} from 'lucide-react';
import { useState } from 'react';

import { FileUpload } from '@/components/settings/controls/file-upload';
import { Header } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';

import { sideload } from '@/features/marketplace/api/install/sideload';
import { uninstallAllWithUndo } from '@/features/marketplace/api/install/uninstall';
import { SideloadFailedModal } from '@/features/marketplace/components/library/sideload-failed-modal';

type Props = { empty: boolean; checking: boolean; onCheck: () => void };

export function LibraryHeader({ empty, checking, onCheck }: Props) {
  const t = useT();
  const [failure, setFailure] = useState<string | null>(null);

  const removeAll = {
    label: t('marketplace.library.remove_all_button'),
    icon: <Trash2Icon />,
    destructive: true,
    onSelect: uninstallAllWithUndo,
  };

  return (
    <>
      <Header title={t('app.tabs.library')}>
        {!empty && (
          <Button
            type="icon"
            onClick={onCheck}
            disabled={checking}
            icon={
              <RefreshCwIcon
                className={cn(checking && 'animate-spin motion-reduce:animate-none')}
              />
            }
            tooltipTitle={t('marketplace.library.check_updates')}
          />
        )}

        <Menu
          trigger={
            <IconButton label={t('marketplace.library.more')}>
              <EllipsisIcon />
            </IconButton>
          }
          items={[
            {
              label: t('setups.share.setup'),
              icon: <Share2Icon />,
              onSelect: () => setSetupDialog({ kind: 'share' }),
            },
            ...(empty ? [] : [removeAll]),
          ]}
        />

        <Menu
          trigger={
            <UIButton>
              <PlusIcon />
              {t('marketplace.library.add')}
            </UIButton>
          }
          items={[
            {
              label: t('marketplace.library.sideload.title'),
              icon: <PackagePlusIcon />,
              onSelect: () => document.getElementById('file-input')?.click(),
            },
            {
              label: t('setups.link.title'),
              icon: <LinkIcon />,
              onSelect: () => setSetupDialog({ kind: 'link' }),
            },
          ]}
        />
      </Header>

      <FileUpload
        id="file-input"
        accept="application/json"
        onLoad={(text) => void sideload(text).then(setFailure)}
      />

      <Modal
        open={failure !== null}
        onClose={() => setFailure(null)}
        title={t('marketplace.library.sideload.failed')}
      >
        <SideloadFailedModal modalClose={() => setFailure(null)} reason={failure ?? ''} />
      </Modal>
    </>
  );
}
