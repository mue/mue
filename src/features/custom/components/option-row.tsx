import { Segmented } from '@mue/ui/segmented';
import type { OptionPlace, OptionValue, RecipeOption } from '@mue/widget-kit/recipe';
import { cn } from 'cn';
import { useState } from 'react';

import { field } from '@/components/classes';
import { DatePicker } from '@/components/settings/controls/date-picker';
import { Dropdown } from '@/components/settings/controls/dropdown';
import { LocationSearch } from '@/components/settings/controls/location-search';
import { Switch } from '@/components/settings/controls/switch';
import { Row } from '@/components/settings/row';
import { useT } from '@/lib/i18n';

import { formatDate, parseDate } from '@/features/countdown/remaining';

const MOST_SEGMENTS = 3;
const LONGEST_SEGMENTS = 24;
const SEARCHABLE_FROM = 10;

type Props = {
  option: RecipeOption;
  value: OptionValue | undefined;
  onChange: (value: OptionValue) => void;
};

type TypedProps = Omit<Props, 'value'> & { value: string; numeric?: boolean };

function TypedField({ option, value, numeric, onChange }: TypedProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    const typed = draft?.trim();

    setDraft(null);

    if (typed === undefined || typed === value || (numeric && !Number.isFinite(Number(typed)))) {
      return;
    }

    onChange(numeric ? Number(typed) : typed);
  };

  return (
    <input
      type={numeric ? 'number' : 'text'}
      value={draft ?? value}
      min={option.min}
      max={option.max}
      placeholder={option.placeholder}
      aria-label={option.label}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          commit();
        }
      }}
      className={cn(field, numeric ? 'w-[120px]' : 'w-[220px]', 'max-w-full')}
    />
  );
}

function ListField({ option, value, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const lines = Array.isArray(value) ? value : [];

  const commit = () => {
    if (draft !== null) {
      onChange(draft.split('\n'));
      setDraft(null);
    }
  };

  return (
    <textarea
      value={draft ?? lines.join('\n')}
      rows={Math.max(3, lines.length + 1)}
      placeholder={option.placeholder}
      aria-label={option.label}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      className={cn(field, 'h-auto w-[220px] max-w-full resize-y py-2')}
    />
  );
}

function ChoiceField({ option, value, onChange }: Props) {
  const choices = (option.choices ?? []).map((choice) => {
    return typeof choice === 'string' ? { value: choice, label: choice } : choice;
  });

  const letters = choices.reduce((total, { label }) => total + label.length, 0);
  const current = String(value ?? '');

  if (choices.length <= MOST_SEGMENTS && letters <= LONGEST_SEGMENTS) {
    return <Segmented label={option.label} value={current} options={choices} onChange={onChange} />;
  }

  return (
    <Dropdown
      label={option.label}
      value={current}
      searchable={choices.length >= SEARCHABLE_FROM}
      items={choices.map((choice) => ({ value: choice.value, text: choice.label }))}
      onChange={onChange}
    />
  );
}

function Control({ option, value, onChange }: Props) {
  const t = useT();
  const { label, type } = option;

  switch (type) {
    case 'text':
      return <TypedField option={option} value={String(value ?? '')} onChange={onChange} />;
    case 'number':
      return <TypedField option={option} value={String(value ?? '')} onChange={onChange} numeric />;
    case 'choice':
      return <ChoiceField option={option} value={value} onChange={onChange} />;
    case 'list':
      return <ListField option={option} value={value} onChange={onChange} />;
    case 'switch':
      return <Switch label={label} value={value === true} onChange={onChange} />;
    case 'date':
      return (
        <DatePicker
          label={label}
          value={parseDate(String(value ?? '')) ?? undefined}
          onChange={(date) => onChange(formatDate(date))}
        />
      );
    case 'place':
      return (
        <LocationSearch
          label={label}
          placeholder={t('weather.settings.location.placeholder')}
          value={value as OptionPlace | null}
          onChange={({ name, lat, lon }) => onChange({ name, lat, lon })}
        />
      );
    default:
      return null;
  }
}

export function OptionRow(props: Props) {
  const { option } = props;

  return (
    <Row title={option.label} description={option.hint}>
      <Control {...props} />
    </Row>
  );
}
