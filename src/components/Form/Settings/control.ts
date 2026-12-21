import { setRawSetting } from 'lib/settings';
import EventBus from 'utils/eventbus';

export type ControlProps<T> = {
  name: string;
  category?: string;
  element?: string;
  onChange?: (value: T) => void;
  disabled?: boolean;
};

export function announce({ category, element }: { category?: string; element?: string }) {
  if (element && !document.querySelector(element)) {
    setRawSetting('showReminder', 'true');
    EventBus.emit('showReminder');
    return;
  }
  EventBus.emit('refresh', category);
}

export const fieldLabel = 'text-[0.75rem] font-medium tracking-[0.5px] text-glass-muted uppercase';
export const resetLink =
  'mt-0! flex cursor-pointer items-center gap-[5px] border-0 bg-transparent p-0 font-[inherit] text-[0.75rem] font-medium tracking-[0.5px] text-brand uppercase hover:opacity-80 [&_svg]:text-[0.75rem]';
