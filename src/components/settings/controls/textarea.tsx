import TextareaAutosize, { type TextareaAutosizeProps } from 'react-textarea-autosize';
import { cn } from 'cn';

export function Textarea({ className, ...props }: TextareaAutosizeProps) {
  return (
    <TextareaAutosize
      className={cn(
        'w-full resize-none overflow-hidden rounded-[12px] border border-solid border-modal-active bg-modal px-4 py-3 text-[0.9375rem] leading-6 text-glass-foreground outline-none transition-[border-color] duration-200 placeholder:text-glass-muted read-only:cursor-not-allowed read-only:opacity-60 hover:border-glass-foreground focus:border-glass-foreground',
        className,
      )}
      {...props}
    />
  );
}
