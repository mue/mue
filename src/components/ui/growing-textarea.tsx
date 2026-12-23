import { useEffect, useRef, useState } from 'react';
import TextareaAutosize, { type TextareaAutosizeProps } from 'react-textarea-autosize';

export function GrowingTextarea(props: TextareaAutosizeProps) {
  const [width, setWidth] = useState(0);
  const field = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));

    observer.observe(field.current!);
    return () => observer.disconnect();
  }, []);

  return <TextareaAutosize ref={field} data-width={width} {...props} />;
}
