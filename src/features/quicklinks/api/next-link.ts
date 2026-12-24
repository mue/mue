type Box = { x: number; y: number; width: number };

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

export function nextLink(boxes: Box[], from: number, key: string, rtl = false) {
  const current = boxes[from];
  const step = STEPS[key];

  if (key === 'Home') {
    return 0;
  }

  if (key === 'End') {
    return boxes.length - 1;
  }

  if (!current) {
    return null;
  }

  if (step) {
    const next = from + (rtl ? -step : step);

    return next in boxes ? next : from;
  }

  if (key !== 'ArrowUp' && key !== 'ArrowDown') {
    return null;
  }

  const direction = key === 'ArrowDown' ? 1 : -1;
  const middle = (box: Box) => box.x + box.width / 2;

  const beyond = boxes
    .map((box, index) => ({
      index,
      down: (box.y - current.y) * direction,
      across: Math.abs(middle(box) - middle(current)),
    }))
    .filter(({ down }) => down > 1);

  const row = Math.min(...beyond.map(({ down }) => down));

  const [closest] = beyond
    .filter(({ down }) => down <= row + 1)
    .toSorted((a, b) => a.across - b.across);

  return closest?.index ?? from;
}
