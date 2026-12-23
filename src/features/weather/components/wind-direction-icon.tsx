import {
  ArrowDownIcon,
  ArrowDownLeftIcon,
  ArrowDownRightIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ArrowUpLeftIcon,
  ArrowUpRightIcon,
} from 'lucide-react';

const directions = [
  ArrowUpIcon,
  ArrowUpLeftIcon,
  ArrowLeftIcon,
  ArrowDownLeftIcon,
  ArrowDownIcon,
  ArrowDownRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
];

export function WindDirectionIcon({ degrees }: { degrees: number }) {
  const Icon = directions[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]!;

  return <Icon />;
}
