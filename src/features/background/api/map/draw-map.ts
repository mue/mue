import type { MapColours } from '@/features/background/api/map/colours';
import {
  type Box,
  LINE_HEIGHT,
  type Place,
  placeLabels,
} from '@/features/background/api/map/labels';
import type { Scene } from '@/features/background/api/map/scene';

type Drawing = {
  scene: Scene;
  colours: MapColours;
  font: string;
  width: number;
  height: number;
};

const MARKER_REACH = 9;
const CREDITS_HEIGHT = 22;
const HALO = 3;

type Stroke = { colour: string; width: number; dash?: number[] };

function stroke(context: CanvasRenderingContext2D, path: Path2D, { colour, width, dash }: Stroke) {
  context.strokeStyle = colour;
  context.lineWidth = width;
  context.setLineDash(dash ?? []);
  context.stroke(path);
}

function fill(context: CanvasRenderingContext2D, path: Path2D, colour: string) {
  context.fillStyle = colour;
  context.fill(path);
}

function drawShapes(context: CanvasRenderingContext2D, { scene, colours }: Drawing) {
  const { areas, lines, roads, boundaries } = scene;

  fill(context, areas.green, colours.quiet);
  fill(context, areas.water, colours.water);
  stroke(context, lines.waterways, { colour: colours.water, width: 1 });

  fill(context, areas.airfields, colours.road);
  stroke(context, lines.runways, { colour: colours.road, width: 1.5 });

  stroke(context, roads.minor, { colour: colours.road, width: 1 });
  stroke(context, roads.motorway, { colour: colours.casing, width: 3.6 });
  stroke(context, roads.major, { colour: colours.road, width: 2 });
  stroke(context, roads.motorway, { colour: colours.road, width: 1.8 });

  stroke(context, boundaries.region, { colour: colours.line, width: 1.2, dash: [1.5, 1.5] });
  stroke(context, boundaries.disputed, { colour: colours.line, width: 1.2, dash: [1.5, 3] });
  stroke(context, boundaries.country, { colour: colours.line, width: 2 });
}

function drawLabels(context: CanvasRenderingContext2D, drawing: Drawing) {
  const { scene, colours, font, width, height } = drawing;

  const fontOf = ({ size, bold }: Place) => `${bold ? 700 : 400} ${size}px ${font}`;

  const measure = (place: Place) => {
    context.font = fontOf(place);

    return Math.max(...place.lines.map((line) => context.measureText(line).width));
  };

  const reserved: Box[] = [
    {
      left: width / 2 - MARKER_REACH,
      top: height / 2 - MARKER_REACH,
      right: width / 2 + MARKER_REACH,
      bottom: height / 2 + MARKER_REACH,
    },
    { left: 0, top: height - CREDITS_HEIGHT, right: width, bottom: height },
  ];

  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.lineWidth = HALO;
  context.strokeStyle = colours.land;
  context.fillStyle = colours.text;
  context.setLineDash([]);

  for (const label of placeLabels(scene.places, measure, { width, height }, reserved)) {
    context.font = fontOf(label);

    label.lines.forEach((line, index) => {
      const y = label.top + (index + 0.5) * label.size * LINE_HEIGHT;

      context.strokeText(line, label.x, y);
      context.fillText(line, label.x, y);
    });
  }
}

export function drawMap(context: CanvasRenderingContext2D, drawing: Drawing) {
  const { colours, width, height } = drawing;

  context.fillStyle = colours.land;
  context.fillRect(0, 0, width, height);
  context.lineCap = 'round';
  context.lineJoin = 'round';

  drawShapes(context, drawing);
  drawLabels(context, drawing);
}
