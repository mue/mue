export type Place = {
  x: number;
  y: number;
  lines: string[];
  size: number;
  bold: boolean;
  priority: number;
};

export type Box = { left: number; top: number; right: number; bottom: number };

export type Label = Place & { top: number };

type Properties = Record<string, number | string | boolean>;
type Area = { width: number; height: number };
type Measure = (place: Place) => number;

export const LINE_HEIGHT = 1.15;

const KINDS: Record<string, { size: number; order: number }> = {
  city: { size: 14, order: 1 },
  town: { size: 12, order: 2 },
  village: { size: 11, order: 3 },
};

const POINT_GAP = 3;
const PADDING = 3;
const RANKS = 100;

export function placeOf(properties: Properties, x: number, y: number): Place | null {
  const kind = KINDS[String(properties.class)];

  const latin = properties['name:latin'] ?? properties.name_en ?? properties.name;
  const local = properties['name:nonlatin'];

  if (!kind || !latin) {
    return null;
  }

  const capital = properties.capital === 2;

  return {
    x,
    y,
    lines: local ? [String(latin), String(local)] : [String(latin)],
    size: kind.size,
    bold: capital,
    priority: (capital ? 0 : kind.order) * RANKS + Number(properties.rank ?? RANKS - 1),
  };
}

const overlaps = (one: Box, other: Box) => {
  return (
    one.left < other.right &&
    one.right > other.left &&
    one.top < other.bottom &&
    one.bottom > other.top
  );
};

function boxFor({ x, y, lines, size }: Place, width: number, above: boolean): Box {
  const height = lines.length * size * LINE_HEIGHT;
  const top = above ? y - POINT_GAP - height : y + POINT_GAP;

  return { left: x - width / 2, top, right: x + width / 2, bottom: top + height };
}

export function placeLabels(places: Place[], measure: Measure, area: Area, reserved: Box[]) {
  const taken = [...reserved];
  const labels: Label[] = [];

  for (const place of places.toSorted((one, other) => one.priority - other.priority)) {
    const width = measure(place);

    const box = [true, false]
      .map((above) => boxFor(place, width, above))
      .find(({ left, top, right, bottom }) => {
        const inside = left >= 0 && top >= 0 && right <= area.width && bottom <= area.height;

        const padded = {
          left: left - PADDING,
          top: top - PADDING,
          right: right + PADDING,
          bottom: bottom + PADDING,
        };

        return inside && !taken.some((other) => overlaps(padded, other));
      });

    if (box) {
      taken.push(box);
      labels.push({ ...place, top: box.top });
    }
  }

  return labels;
}
