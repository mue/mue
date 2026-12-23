import {
  WiDirectionDown,
  WiDirectionDownLeft,
  WiDirectionDownRight,
  WiDirectionLeft,
  WiDirectionRight,
  WiDirectionUp,
  WiDirectionUpLeft,
  WiDirectionUpRight,
} from 'react-icons/wi';

const directions = [
  WiDirectionUp,
  WiDirectionUpLeft,
  WiDirectionLeft,
  WiDirectionDownLeft,
  WiDirectionDown,
  WiDirectionDownRight,
  WiDirectionRight,
  WiDirectionUpRight,
];

export function WindDirectionIcon({ degrees }: { degrees: number }) {
  const Icon = directions[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]!;
  return <Icon />;
}
