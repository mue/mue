import { MARKETPLACE_URL } from '@/config/constants';
import { edgeBox, type Box, type Direction } from '@/lib/spatial-navigation/boxes';
import { moveFrom, startSpatialNavigation } from '@/lib/spatial-navigation/spatial-navigation';

const SITE_ORIGIN = new URL(MARKETPLACE_URL).origin;

const shift = ({ left, top, right, bottom }: Box, x: number, y: number): Box => {
  return { left: left + x, right: right + x, top: top + y, bottom: bottom + y };
};

export function startFrameNavigation() {
  const supported = new WeakSet<HTMLIFrameElement>();

  const options = {
    canEnter: (frame: HTMLIFrameElement) => supported.has(frame),
    onEnter: (frame: HTMLIFrameElement, direction: Direction, from: Box) => {
      const { left, top } = frame.getBoundingClientRect();
      const payload = { direction, from: shift(from, -left, -top) };

      frame.contentWindow?.postMessage({ type: 'marketplace:focus:enter', payload }, SITE_ORIGIN);
    },
  };

  const receive = ({ origin, source, data }: MessageEvent) => {
    const type = data?.type;

    if (origin !== SITE_ORIGIN || !String(type).startsWith('marketplace:focus:')) {
      return;
    }

    const frame = [...document.querySelectorAll('iframe')].find((element) => {
      return element.contentWindow === source;
    });

    if (!frame) {
      return;
    }

    if (type === 'marketplace:focus:ready') {
      supported.add(frame);
    }

    if (type === 'marketplace:focus:leave' && document.activeElement === frame) {
      const { direction, from }: { direction: Direction; from: Box } = data.payload;
      const area = frame.getBoundingClientRect();
      const start = edgeBox(area, shift(from, area.left, area.top), direction);

      moveFrom(start, direction, options);
    }
  };

  window.addEventListener('message', receive);
  const stop = startSpatialNavigation(options);

  return () => {
    window.removeEventListener('message', receive);
    stop();
  };
}
