type Box = { x: number; y: number; width: number; height: number };

export type Step = 'left' | 'right' | 'up' | 'down';

const middle = ({ x, width }: Box) => x + width / 2;
const inRow = (box: Box, other: Box) => Math.abs(box.y - other.y) < other.height / 2;

export function stepInGrid(boxes: Box[], from: number, step: Step): number | null {
  const current = boxes[from];

  if (!current) {
    return null;
  }

  const sideways = step === 'left' || step === 'right';
  const forwards = step === 'right' || step === 'down';

  const ahead = boxes.filter((box) => {
    const distance = sideways ? box.x - current.x : box.y - current.y;

    return inRow(box, current) === sideways && (forwards ? distance > 0 : distance < 0);
  });

  const cost = (box: Box) => {
    const across = Math.abs(middle(box) - middle(current));

    return sideways ? across : Math.abs(box.y - current.y) * boxes.length * 100 + across;
  };

  const [nearest] = ahead.toSorted((a, b) => cost(a) - cost(b));

  return nearest ? boxes.indexOf(nearest) : null;
}
