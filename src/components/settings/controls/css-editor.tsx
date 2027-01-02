import { cn } from 'cn';
import { type KeyboardEvent, useId, useRef } from 'react';

import { field } from '@/components/classes';
import { type ControlProps, useControl } from '@/components/settings/controls/control';
import { type Edit, typingEdit } from '@/components/settings/controls/css-typing';
import { useT } from '@/lib/i18n';

const TOKENS =
  /(?<comment>\/\*[\s\S]*?(?:\*\/|$))|(?<text>"[^"\n]*"?|'[^'\n]*'?)|(?<property>[\w-]+)(?=\s*:[^{}]*(?:[;}]|$))|(?<number>#[\da-f]{3,8}\b|(?<![\w-])-?\d*\.?\d+[a-z%]*)|(?<rule>@[\w-]+|!important)/gi;

const COLOURS: Record<string, string> = {
  comment: 'text-muted-foreground italic',
  text: 'text-syntax-text',
  property: 'text-syntax-property',
  number: 'text-syntax-number',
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

function apply(input: HTMLTextAreaElement, { from, to, text, select }: Edit) {
  const direction = input.selectionDirection;

  input.setSelectionRange(from, to);
  document.execCommand(text ? 'insertText' : 'delete', false, text);
  input.setSelectionRange(...select, direction);
}

const type =
  'm-0 font-mono! text-[13px] leading-[1.6] break-words whitespace-pre-wrap [tab-size:2]';

type Props = { name: ControlProps<string>['name']; label: string; placeholder?: string };

export function CssEditor({ name, label, placeholder }: Props) {
  const t = useT();
  const [value, setValue] = useControl<string>(name, '');

  const tabLeaves = useRef(false);
  const pointed = useRef(false);
  const hint = useId();

  const press = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const { key, shiftKey, currentTarget: input } = event;
    const shortcut = event.ctrlKey || event.metaKey || event.altKey;

    if (shortcut || event.nativeEvent.isComposing || key === 'Shift') {
      return;
    }

    if (key === 'Escape') {
      tabLeaves.current = true;
      return;
    }

    if (key === 'Tab' && tabLeaves.current) {
      return;
    }

    tabLeaves.current = false;

    const edit = typingEdit(key, input.value, input.selectionStart, input.selectionEnd, shiftKey);

    if (key !== 'Tab' && !edit) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (edit) {
      apply(input, edit);
    }
  };

  return (
    <div>
      <div
        className={cn(
          field,
          'relative h-auto w-full p-0 focus-within:ring-2 focus-within:ring-ring!',
        )}
      >
        <pre aria-hidden className={cn(type, 'min-h-32 px-3 py-3 *:font-mono!')}>
          {highlight(value)}
          {'\n'}
        </pre>

        <textarea
          value={value}
          aria-label={label}
          aria-describedby={hint}
          placeholder={placeholder}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={press}
          onPointerDown={() => {
            pointed.current = true;
            tabLeaves.current = false;
          }}
          onFocus={(event) => {
            tabLeaves.current = !pointed.current && event.relatedTarget !== null;
          }}
          onBlur={() => (pointed.current = false)}
          className={cn(
            type,
            'absolute inset-0 box-border size-full resize-none overflow-hidden border-0 bg-transparent px-3 py-3 text-transparent caret-foreground outline-hidden placeholder:text-muted-foreground',
          )}
        />
      </div>

      <p id={hint} className="m-0 mt-2 px-1 text-[12px] leading-[1.5] text-muted-foreground">
        {t('settings.advanced.custom_css.keys')}
      </p>
    </div>
  );
}
