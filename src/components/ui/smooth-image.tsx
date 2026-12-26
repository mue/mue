import { cn } from 'cn';
import { useState, type ComponentProps } from 'react';

export function SmoothImage({ className, onLoad, alt = '', ...props }: ComponentProps<'img'>) {
  const [loaded, setLoaded] = useState(false);

  const showWhenReady = (image: HTMLImageElement | null) => {
    if (image?.complete && image.naturalWidth) {
      setLoaded(true);
    }
  };

  return (
    <img
      {...props}
      alt={alt}
      ref={showWhenReady}
      data-glide
      onLoad={(event) => {
        setLoaded(true);
        onLoad?.(event);
      }}
      className={cn(
        'transition-opacity duration-300 ease-out motion-reduce:transition-none',
        !loaded && 'opacity-0',
        className,
      )}
    />
  );
}
