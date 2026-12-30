import { cn } from 'cn';

import { digitSet } from '@/utils/format/digit-set';

const drawn = 'not-italic after:content-[attr(data-character)]';

const asWideAsTheWidest =
  'inline-block text-center before:invisible before:block before:h-0 before:overflow-hidden before:whitespace-pre before:content-[attr(data-digits)]';

export function SteadyDigits({ text }: { text: string }) {
  return (
    <bdi dir="ltr" className="relative whitespace-nowrap">
      <span className="sr-only">{text}</span>

      {[...text].map((character, index) => {
        const digits = digitSet(character);

        return (
          <i
            key={index}
            aria-hidden
            data-character={character}
            data-digits={digits?.join('\n')}
            className={cn(drawn, digits && asWideAsTheWidest)}
          />
        );
      })}
    </bdi>
  );
}
