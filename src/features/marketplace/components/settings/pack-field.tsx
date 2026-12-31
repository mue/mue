import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';

import { field as fieldStyle } from '@/components/classes';
import { ChipSelect } from '@/components/settings/controls/chip-select';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { Slider } from '@/components/settings/controls/slider';
import { Switch } from '@/components/settings/controls/switch';
import { Row } from '@/components/settings/row';

import { categoriesQuery, type Category } from '@/features/marketplace/api/categories';
import type { SettingsField } from '@/features/marketplace/types';

type ControlProps = { field: SettingsField; value: unknown; onChange: (value: unknown) => void };

function Choices({ field, value, onChange }: ControlProps) {
  const { data: categories = [] } = useQuery({
    ...categoriesQuery,
    enabled: field.dynamic === true && field.options_source === 'api:categories',
  });

  return (
    <ChipSelect
      label={field.label}
      value={value ? String(value).split(',') : []}
      options={field.dynamic ? categories : ((field.options ?? []) as unknown as Category[])}
      onChange={onChange}
    />
  );
}

function Control({ field, value, onChange }: ControlProps) {
  switch (field.type) {
    case 'dropdown':
      return (
        <Dropdown
          label={field.label}
          value={String(value ?? '')}
          default={field.default === undefined ? undefined : String(field.default)}
          items={(field.options ?? []).map((option) => ({
            value: option.value,
            text: option.label,
          }))}
          onChange={onChange}
        />
      );
    case 'chipselect':
      return <Choices field={field} value={value} onChange={onChange} />;
    case 'text':
      return (
        <input
          type={field.secure ? 'password' : 'text'}
          aria-label={field.label}
          value={String(value ?? '')}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder || ''}
          className={cn(fieldStyle, 'w-[260px] max-w-full')}
        />
      );
    case 'switch':
      return <Switch value={String(value) === 'true'} label={field.label} onChange={onChange} />;
    case 'slider':
      return (
        <Slider
          title={field.label}
          value={Number(value ?? field.min ?? 0)}
          min={Number(field.min) || 0}
          max={Number(field.max) || 100}
          step={Number(field.step) || 1}
          onChange={onChange}
        />
      );
    default:
      return null;
  }
}

type Props = {
  field: SettingsField;
  stored: string | undefined;
  onChange: (value: string) => void;
};

export function PackField({ field, stored, onChange }: Props) {
  const value = field.secure && stored ? atob(stored) : (stored ?? field.default);

  return (
    <Row
      title={field.label}
      description={field.type === 'text' && field.help_text}
      stacked={field.type === 'chipselect'}
    >
      <Control
        field={field}
        value={value}
        onChange={(next) => onChange(field.secure ? btoa(String(next)) : String(next))}
      />
    </Row>
  );
}
