import { memo, useCallback, useEffect, useRef, type ChangeEvent, type CSSProperties } from 'react';

import { cn } from 'cn';

type TextareaProps = {
  value: string;
  onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  minRows?: number;
  maxRows?: number;
  className?: string;
  style?: CSSProperties;
  readOnly?: boolean;
};

const Textarea = memo(
  ({
    value,
    onChange,
    placeholder,
    minRows = 1,
    maxRows,
    className,
    style,
    readOnly,
  }: TextareaProps) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const adjustHeight = useCallback(() => {
      const textarea = textareaRef.current;
      if (!textarea) {
        return;
      }

      textarea.style.height = 'auto';

      const computedStyle = window.getComputedStyle(textarea);
      const lineHeight = parseInt(computedStyle.lineHeight) || 24;
      const paddingTop = parseInt(computedStyle.paddingTop) || 0;
      const paddingBottom = parseInt(computedStyle.paddingBottom) || 0;

      const minHeight = minRows * lineHeight + paddingTop + paddingBottom;
      const maxHeight = maxRows ? maxRows * lineHeight + paddingTop + paddingBottom : Infinity;

      const newHeight = Math.min(Math.max(textarea.scrollHeight, minHeight), maxHeight);
      textarea.style.height = `${newHeight}px`;
    }, [minRows, maxRows]);

    useEffect(() => {
      adjustHeight();
    }, [value, adjustHeight]);

    useEffect(() => {
      adjustHeight();
      window.addEventListener('resize', adjustHeight);
      return () => window.removeEventListener('resize', adjustHeight);
    }, [adjustHeight]);

    return (
      <textarea
        ref={textareaRef}
        className={cn(
          'w-full resize-none overflow-hidden rounded-[12px] border border-solid border-modal-active bg-modal px-4 py-3 text-[0.9375rem] leading-6 text-glass-foreground outline-none transition-all duration-200 ease-[ease] placeholder:text-glass-muted read-only:cursor-not-allowed read-only:opacity-60 hover:border-glass-foreground focus:border-glass-foreground',
          className,
        )}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        style={style}
        readOnly={readOnly}
        rows={minRows}
      />
    );
  },
);

Textarea.displayName = 'Textarea';

export { Textarea as default, Textarea };
