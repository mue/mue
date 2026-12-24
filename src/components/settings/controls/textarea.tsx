import { cn } from 'cn';
import TextareaAutosize, { type TextareaAutosizeProps } from 'react-textarea-autosize';

import { field } from '@/components/classes';

export function Textarea({ className, ...props }: TextareaAutosizeProps) {
  return (
    <TextareaAutosize
      className={cn(field, 'h-auto w-full resize-none py-2 leading-[1.5]', className)}
      {...props}
    />
  );
}
