const DIRECTIONS = [
  'to right',
  'to left',
  'to bottom',
  'to top',
  'to bottom right',
  'to bottom left',
  'to top right',
  'to top left',
];

const randomColour = () => {
  return '#000000'.replace(/0/g, () => Math.floor(Math.random() * 16).toString(16));
};

export function randomColourStyleBuilder(type: string) {
  const direction = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
  const style =
    type === 'random_gradient'
      ? `background:linear-gradient(${direction}, ${randomColour()}, ${randomColour()});`
      : `background:${randomColour()};`;

  return { type: 'colour', style };
}
