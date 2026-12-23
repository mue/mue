import { announce, useControl, type ControlProps } from '@/components/settings/controls/control';
import { Switch as SwitchButton } from '@/components/ui/switch';

import { postEvent } from '@/features/stats/api/stats';

type Props = Omit<ControlProps<boolean>, 'name'> & {
  name?: ControlProps<boolean>['name'];
  value?: boolean;
  label: string;
};

export function Switch({ name, value, label, element, onChange, disabled }: Props) {
  const [checked, setChecked] = useControl<boolean>(name, value ?? false);

  const toggle = (next: boolean) => {
    setChecked(next);
    onChange?.(next);

    if (name) {
      postEvent('setting', `${name} ${next ? 'enabled' : 'disabled'}`);
    }

    announce(element);
  };

  return (
    <SwitchButton checked={checked} onChange={toggle} disabled={disabled} aria-label={label} />
  );
}
