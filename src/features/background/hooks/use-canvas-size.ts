import { type RefObject, useEffect, useState } from 'react';

type Size = { width: number; height: number; ratio: number };

export function useCanvasSize(element: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState<Size | null>(null);

  useEffect(() => {
    const measured = element.current;

    if (!measured) {
      return;
    }

    let density: MediaQueryList;

    const measure = () => {
      const { clientWidth: width, clientHeight: height } = measured;
      const ratio = window.devicePixelRatio * (measured.currentCSSZoom ?? 1);

      if (width && height) {
        setSize((current) => {
          const same =
            current?.width === width && current.height === height && current.ratio === ratio;

          return same ? current : { width, height, ratio };
        });
      }
    };

    const watchDensity = () => {
      density?.removeEventListener('change', watchDensity);
      density = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      density.addEventListener('change', watchDensity);
      measure();
    };

    const observer = new ResizeObserver(measure);

    observer.observe(measured);
    watchDensity();

    return () => {
      observer.disconnect();
      density.removeEventListener('change', watchDensity);
    };
  }, [element]);

  return size;
}
