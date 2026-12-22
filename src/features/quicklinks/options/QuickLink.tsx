import type { ComponentType, MouseEvent, ReactNode } from 'react';
import { MdCancel, MdDragHandle, MdEdit } from 'react-icons/md';
import { Button as LegacyButton } from 'components/Elements';
import { SmartIcon as LegacySmartIcon } from 'components/Elements/SmartIcon';
import { useT } from 'contexts';

type Item = { key: string; name: string; url: string; icon?: string };

const Button = LegacyButton as ComponentType<{
  type: string;
  onClick: (event: MouseEvent) => void;
  icon: ReactNode;
  label: string;
}>;

const SmartIcon = LegacySmartIcon as unknown as ComponentType<{ item: Item; size: number }>;

type Props = {
  item: Item;
  startEditLink: (item: Item) => void;
  deleteLink: (key: string, event: MouseEvent) => void;
};

export function QuickLink({ item, startEditLink, deleteLink }: Props) {
  const t = useT();

  return (
    <div className="flex cursor-default flex-row items-center justify-between gap-3 rounded-[12px] border border-solid border-white/3 bg-modal p-2.5 text-glass-foreground shadow-[0_0_0_1px_var(--modal-active)] transition-[box-shadow,transform,opacity] duration-150 select-none">
      <div
        aria-hidden
        className="me-1 flex cursor-grab items-center justify-center rounded-[8px] p-1.5 text-[20px] text-black/65 transition-[background,color] duration-[120ms] hover:bg-black/2 hover:text-black/90 dark:text-white/65 dark:hover:bg-white/2 dark:hover:text-white/90"
      >
        <MdDragHandle />
      </div>
      <div className="rounded-full bg-[linear-gradient(#fff,#ddd)] p-[15px] text-[25px] shadow-[0_0_0_1px_var(--glass-ring)] dark:bg-[linear-gradient(#0e1013,#322a2a)]">
        <SmartIcon item={item} size={30} />
      </div>
      <div className="flex min-w-0 flex-auto flex-col">
        <div className="flex items-center gap-[25px] overflow-hidden text-[0.95rem] font-semibold text-ellipsis whitespace-nowrap">
          {item.name}
        </div>
        <div className="overflow-hidden text-[13px] text-ellipsis whitespace-nowrap text-glass-muted">
          <a
            className="cursor-pointer text-[14px] text-glass-muted no-underline"
            target="_blank"
            rel="noopener noreferrer"
            href={item.url}
          >
            {item.url}
          </a>
        </div>
      </div>
      <div className="flex items-center gap-[25px]">
        <Button
          type="settings"
          onClick={() => startEditLink(item)}
          icon={<MdEdit />}
          label={t('modals.main.settings.sections.quicklinks.edit')}
        />
        <Button
          type="settings"
          onClick={(event) => deleteLink(item.key, event)}
          icon={<MdCancel />}
          label={t('modals.main.marketplace.product.buttons.remove')}
        />
      </div>
    </div>
  );
}

export default QuickLink;
