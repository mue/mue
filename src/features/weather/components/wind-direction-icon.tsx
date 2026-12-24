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

import { useT } from '@/lib/i18n';

const directions = [
  ['north', ArrowDownIcon],
  ['north_east', ArrowDownLeftIcon],
  ['east', ArrowLeftIcon],
  ['south_east', ArrowUpLeftIcon],
  ['south', ArrowUpIcon],
  ['south_west', ArrowUpRightIcon],
  ['west', ArrowRightIcon],
  ['north_west', ArrowDownRightIcon],
] as const;

export function WindDirectionIcon({ degrees }: { degrees: number }) {
  const t = useT();
  const [name, Icon] = directions[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]!;

  return (
    <>
      <Icon />
      <span className="sr-only">{t(`weather.widget.wind_from.${name}`)}</span>
    </>
  );
}
