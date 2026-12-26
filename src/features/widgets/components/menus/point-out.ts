import { widgetElement } from '@/features/widgets/editor/measure';

const SHOWN_FOR = 2000;

export function pointOut(id: string, tries = 60) {
  requestAnimationFrame(() => {
    const element = widgetElement(id);

    if (!element && tries > 0) {
      pointOut(id, tries - 1);
      return;
    }

    const around = {
      outlineStyle: 'solid',
      outlineWidth: '2px',
      outlineOffset: '8px',
      borderRadius: '10px',
    };

    element?.animate(
      [
        { ...around, outlineColor: 'rgb(255 255 255 / 80%)' },
        { ...around, outlineColor: 'rgb(255 255 255 / 80%)', offset: 0.85 },
        { ...around, outlineColor: 'rgb(255 255 255 / 0%)' },
      ],
      SHOWN_FOR,
    );
  });
}
