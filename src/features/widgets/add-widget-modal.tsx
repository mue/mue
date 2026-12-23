import { useState } from 'react';
import { MdCheck, MdClose, MdWidgets } from 'react-icons/md';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import type { CustomWidget } from '@/features/widgets/custom-widget-list';
import {
  addModal,
  addModalBody,
  addModalFooter,
  closeButton,
  modalHeader,
  titleStyle,
} from '@/components/classes';

export const POSITION_KEYS = {
  center: 'center',
  'top-left': 'top_left',
  'top-right': 'top_right',
  'bottom-left': 'bottom_left',
  'bottom-right': 'bottom_right',
} as const;
const places = Object.keys(POSITION_KEYS) as (keyof typeof POSITION_KEYS)[];
const singleLine = (value: string) => value.replace(/(\r\n|\n|\r)/gm, '');

export type WidgetFields = Pick<CustomWidget, 'name' | 'url' | 'position' | 'renderAbove'>;

type Props = {
  error: string;
  editing?: CustomWidget | null;
  onSave: (fields: WidgetFields) => void;
  onClose: () => void;
};

const field =
  'h-14 rounded-[12px] border border-solid border-modal-active bg-modal px-4 py-0 text-[1rem] text-glass-foreground outline-none transition-all duration-200 ease-[ease] placeholder:text-glass-muted hover:border-glass-foreground focus:border-glass-foreground';

export function AddWidgetModal({ error, editing, onSave, onClose }: Props) {
  const t = useT();
  const [name, setName] = useState(editing?.name ?? '');
  const [url, setUrl] = useState(editing?.url ?? '');
  const [position, setPosition] = useState(editing?.position ?? 'center');
  const [renderAbove, setRenderAbove] = useState(editing?.renderAbove ?? false);

  return (
    <div className={cn(addModal, 'w-[600px] max-w-[90vw]')}>
      <div className={modalHeader}>
        <span className={titleStyle}>
          {editing
            ? t('modals.main.settings.sections.advanced.custom_widget.edit')
            : t('modals.main.settings.sections.advanced.custom_widget.new')}
        </span>
        <Hint label={t('modals.main.settings.buttons.close')}>
          <div className="relative grid">
            <button
              type="button"
              className={cn(
                closeButton,
                'float-none! grid! h-auto! bg-transparent! p-[15px]! shadow-none!',
              )}
              onClick={onClose}
              aria-label={t('modals.main.settings.buttons.close')}
            >
              <MdClose />
            </button>
          </div>
        </Hint>
      </div>
      <div className={addModalBody}>
        <div className="col-span-2 flex flex-col gap-2">
          <input
            type="text"
            className={field}
            placeholder={t('modals.main.settings.sections.advanced.custom_widget.name')}
            aria-label={t('modals.main.settings.sections.advanced.custom_widget.name')}
            value={name}
            onChange={(event) => setName(singleLine(event.target.value))}
          />
        </div>
        <div className="col-span-2 flex flex-col gap-2">
          <input
            type="text"
            className={field}
            placeholder={t('modals.main.settings.sections.advanced.custom_widget.url')}
            aria-label={t('modals.main.settings.sections.advanced.custom_widget.url')}
            value={url}
            onChange={(event) => setUrl(singleLine(event.target.value))}
          />
        </div>
        <div className="col-span-2 flex flex-col gap-2">
          <select
            className={field}
            value={position}
            onChange={(event) => setPosition(event.target.value)}
          >
            {places.map((place) => (
              <option key={place} value={place}>
                {t(
                  `modals.main.settings.sections.advanced.custom_widget.positions.${POSITION_KEYS[place]}`,
                )}
              </option>
            ))}
          </select>
        </div>
        <div className="col-span-2 flex flex-col gap-2">
          <label className="group relative flex w-full cursor-pointer items-center justify-between py-2">
            <span className="pointer-events-none flex-1 text-[1rem] text-glass-foreground transition-colors duration-200 group-hover:text-[#ff5c25]">
              {t('modals.main.settings.sections.advanced.custom_widget.render_above')}
            </span>
            <input
              type="checkbox"
              checked={renderAbove}
              onChange={(event) => setRenderAbove(event.target.checked)}
              className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
            />
            <span
              className={cn(
                'pointer-events-none flex size-6 shrink-0 items-center justify-center rounded-[6px] border-2 border-solid border-modal-active bg-modal text-glass-foreground transition-all duration-200 peer-focus-visible:shadow-[0_0_0_3px_#ff5c25] [&_svg]:text-[1.125rem] [&_svg]:text-white',
                renderAbove && 'border-[#ff5c25] bg-[#ff5c25]',
              )}
            >
              {renderAbove && <MdCheck />}
            </span>
          </label>
        </div>
      </div>
      <div className={addModalFooter}>
        <span className="pl-[5px] text-[16px] text-[#e74c3c]">{error}</span>
        <Button
          type="settings"
          onClick={() => onSave({ name, url, position, renderAbove })}
          icon={<MdWidgets />}
          label={
            editing
              ? t('modals.main.settings.sections.advanced.custom_widget.edit')
              : t('modals.main.settings.sections.advanced.custom_widget.add')
          }
        />
      </div>
    </div>
  );
}
