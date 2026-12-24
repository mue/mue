import { useState } from 'react';
import { useStore } from 'zustand';

import { Modal } from '@/components/ui/modal';
import { useT } from '@/lib/i18n';
import { closeSetupDialog as close, uiStore } from '@/lib/ui';

import { FindDialog } from '@/features/custom/components/find-dialog';
import { ProblemsDialog } from '@/features/custom/components/problems-dialog';
import { WidgetPackDialog } from '@/features/custom/components/widget-pack-dialog';
import { PackDialog } from '@/features/marketplace/components/pack-dialog';
import { AddDialog } from '@/features/setups/components/add-dialog';
import { LinkDialog, readLink } from '@/features/setups/components/link-dialog';
import { ShareDialog } from '@/features/setups/components/share-dialog';
import { UseDialog } from '@/features/setups/components/use-dialog';
import type { SetupDialog } from '@/features/setups/dialog';

function Content({ dialog }: { dialog: SetupDialog }) {
  const t = useT();

  switch (dialog.kind) {
    case 'link': {
      const read = dialog.text ? readLink(dialog.text, t('setups.shared_setup')) : null;

      return read && 'dialog' in read ? (
        <Content dialog={read.dialog} />
      ) : (
        <LinkDialog error={read?.error} onClose={close} />
      );
    }
    case 'use':
      return <UseDialog {...dialog} onClose={close} />;
    case 'add':
      return <AddDialog {...dialog} onClose={close} />;
    case 'widget':
      return <WidgetPackDialog {...dialog} onClose={close} />;
    case 'pack':
      return <PackDialog item={dialog.item} onClose={close} />;
    case 'problems':
      return <ProblemsDialog {...dialog} onClose={close} />;
    case 'find':
      return <FindDialog id={dialog.id} onClose={close} />;
    case 'share':
      return <ShareDialog widget={dialog.widget} onClose={close} />;
  }
}

const titles = {
  link: 'setups.link.title',
  use: 'setups.use.button',
  add: 'setups.add.button',
  widget: 'setups.add.button',
  pack: 'common.actions.add',
  problems: 'custom.problems.title_unnamed',
  find: 'custom.settings.title',
  share: 'setups.share.button',
} as const;

export function SetupDialogs() {
  const t = useT();
  const dialog = useStore(uiStore, (state) => state.setupDialog);

  const [last, setLast] = useState(dialog);
  const [opened, setOpened] = useState(0);

  if (dialog && dialog !== last) {
    setLast(dialog);
    setOpened(opened + 1);
  }

  return (
    <Modal open={dialog !== null} onClose={close} title={t(titles[last?.kind ?? 'link'])}>
      {last && <Content key={opened} dialog={last} />}
    </Modal>
  );
}
