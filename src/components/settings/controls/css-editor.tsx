import { cn } from 'cn';

import { field } from '@/components/classes';
import { useControl, type ControlProps } from '@/components/settings/controls/control';

const TOKENS =
  /(?<comment>\/\*[\s\S]*?(?:\*\/|$))|(?<text>"[^"\n]*"?|'[^'\n]*'?)|(?<property>[\w-]+)(?=\s*:[^{}]*(?:[;}]|$))|(?<number>#[\da-f]{3,8}\b|(?<![\w-])-?\d*\.?\d+[a-z%]*)|(?<rule>@[\w-]+|!important)/gi;

const COLOURS: Record<string, string> = {
  comment: 'text-muted-foreground italic',
  text: 'text-emerald-700 dark:text-emerald-300',
  property: 'text-sky-700 dark:text-sky-300',
  number: 'text-amber-700 dark:text-amber-300',
  rule: 'text-brand-ink',
};

function highlight(css: string) {
  const parts = [];
  let end = 0;

  for (const { 0: text, index, groups } of css.matchAll(TOKENS)) {
    const kind = Object.keys(groups!).find((name) => groups![name] !== undefined)!;

    parts.push(
      css.slice(end, index),
      <span key={index} className={COLOURS[kind]}>
        {text}
      </span>,
    );

    end = index + text.length;
  }

  return [...parts, css.slice(end)];
}

const type = 'm-0 font-mono! text-[13px] leading-[1.6] break-words whitespace-pre-wrap';

type Props = { name: ControlProps<string>['name']; label: string; placeholder?: string };

export function CssEditor({ name, label, placeholder }: Props) {
  const [value, setValue] = useControl<string>(name, '');

  return (
    <div className={cn(field, 'relative h-auto w-full p-0')}>
      <pre aria-hidden className={cn(type, 'min-h-32 px-3 py-3 *:font-mono!')}>
        {highlight(value)}
        {'\n'}
      </pre>

      <textarea
        value={value}
        aria-label={label}
        placeholder={placeholder}
        spellCheck={false}
        onChange={(event) => setValue(event.target.value)}
        className={cn(
          type,
          'absolute inset-0 box-border size-full resize-none overflow-hidden border-0 bg-transparent px-3 py-3 text-transparent caret-foreground outline-hidden placeholder:text-muted-foreground',
        )}
      />
    </div>
  );
}
