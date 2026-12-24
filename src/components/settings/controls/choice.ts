import { useControl, type ControlProps } from '@/components/settings/controls/control';

import { postEvent } from '@/features/stats/api/stats';

export function useChoice({ name, onChange }: ControlProps<string>) {
  const [value, setValue] = useControl<string>(name, '');

  const select = (next: string) => {
    setValue(next);
    onChange?.(next);
    postEvent('setting', `${name} from ${value} to ${next}`);
  };

  return [value, select] as const;
}
