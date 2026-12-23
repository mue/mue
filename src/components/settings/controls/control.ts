import { setRawSetting } from '@/lib/settings';

export type ControlProps<T> = {
  name: string;
  element?: string;
  onChange?: (value: T) => void;
  disabled?: boolean;
};

export function announce(element?: string) {
  if (element && !document.querySelector(element)) setRawSetting('showReminder', 'true');
}

export const fieldLabel = 'text-[0.75rem] font-medium tracking-[0.5px] text-glass-muted uppercase';
