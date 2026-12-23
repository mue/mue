import type { SVGProps } from 'react';
import type { SimpleIcon } from 'simple-icons';

type Props = SVGProps<SVGSVGElement> & { icon: SimpleIcon };

export function BrandIcon({ icon, ...props }: Props) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden {...props}>
      <path d={icon.path} />
    </svg>
  );
}
