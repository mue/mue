import { menuItem, menuList, menuSurface } from '@mue/ui/menu-styles';
import { Trail } from '@mue/ui/motion';
import { Skeleton } from '@mue/ui/skeleton';
import { cn } from 'cn';
import { CheckIcon, ChevronDownIcon, UserIcon } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { useState, type KeyboardEvent, type ReactNode } from 'react';

import { cellStyles } from '@/components/settings/text-rows';
import { Hint } from '@/components/ui/hint';
import { SmoothImage } from '@/components/ui/smooth-image';
import { useOffline } from '@/hooks/use-offline';
import { useT } from '@/lib/i18n';
import { times } from '@/utils/values/times';

import { useAuthorLookup, usePeople } from '@/features/quote/hooks/use-author-lookup';
import { JUST_A_NAME, type CustomQuote } from '@/features/quote/settings';

function Portrait({ image }: { image?: string | null }) {
  return (
    <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-[8px] bg-secondary text-[15px] text-muted-foreground">
      <UserIcon aria-hidden />

      {image && (
        <SmoothImage
          key={image}
          src={image}
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
}

type ChoiceProps = { value: string; image?: string | null; name: string; about?: ReactNode };

function Choice({ value, image, name, about }: ChoiceProps) {
  return (
    <DropdownMenu.RadioItem value={value} className={cn(menuItem, 'h-auto gap-3 py-1.5')}>
      <Portrait image={image} />

      <span className="min-w-0 flex-1">
        <span className="block truncate">{name}</span>
        {about && <span className="block truncate text-[12px] text-muted-foreground">{about}</span>}
      </span>

      <DropdownMenu.ItemIndicator>
        <CheckIcon aria-hidden className="block text-[16px] text-brand-ink" />
      </DropdownMenu.ItemIndicator>
    </DropdownMenu.RadioItem>
  );
}

type PickerProps = {
  author: string;
  person: string;
  onChoose: (person: string) => void;
};

function PersonPicker({ author, person, onChoose }: PickerProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const { data: people = [], isPending, isError } = usePeople(author, open);

  const title = t('quote.settings.person.title');

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <Hint label={title}>
        <DropdownMenu.Trigger
          aria-label={t('quote.settings.person.of', { name: author })}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-[8px] border-0 bg-transparent p-0 text-[16px] text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-secondary motion-reduce:transition-none"
        >
          <ChevronDownIcon aria-hidden />
        </DropdownMenu.Trigger>
      </Hint>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          collisionPadding={8}
          className={cn(
            menuSurface,
            menuList,
            'relative isolate max-h-[min(480px,var(--radix-dropdown-menu-content-available-height))]! w-[300px] max-w-[calc(100vw-16px)]',
          )}
        >
          <Trail follow="focus" item='[role="menuitemradio"]' />

          <DropdownMenu.Label className="px-2.5 py-1.5 text-[12px] text-muted-foreground">
            {title}
          </DropdownMenu.Label>

          <DropdownMenu.RadioGroup value={person} onValueChange={onChoose}>
            {isPending &&
              times(3).map((index) => (
                <div key={index} aria-hidden className="flex items-center gap-3 px-2.5 py-1.5">
                  <Skeleton className="size-8 rounded-[8px]" />
                  <Skeleton className="h-3.5 w-36" />
                </div>
              ))}

            {people.map(({ id, name, about, image }) => (
              <Choice key={id} value={id} image={image} name={name} about={about} />
            ))}

            {isError && (
              <p role="status" className="m-0 px-2.5 py-2 text-[13px] text-muted-foreground">
                {t('quote.settings.person.failed')}
              </p>
            )}

            <DropdownMenu.Separator className="mx-1.5 my-1 h-px bg-border" />

            <Choice
              value={JUST_A_NAME}
              name={t('quote.settings.person.none.title')}
              about={t('quote.settings.person.none.description')}
            />
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

type Props = {
  quote: CustomQuote;
  label: string;
  onChange: (changes: Partial<CustomQuote>) => void;
  onEnter: () => void;
};

export function AuthorCell({ quote, label, onChange, onEnter }: Props) {
  const t = useT();
  const offline = useOffline();
  const { found, looking, failed } = useAuthorLookup(quote);

  const author = quote.author.trim();

  const about = () => {
    if (looking) {
      return t('quote.settings.person.looking');
    }

    if (failed) {
      return t('quote.settings.person.failed');
    }

    return (
      found?.occupation ??
      found?.description ??
      (found ? '' : t('quote.settings.person.none.title'))
    );
  };

  const enter = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onEnter();
    }
  };

  return (
    <div className={cn('flex min-w-0 items-center gap-1', author && !offline && 'ps-2.5')}>
      {author && !offline && <Portrait image={found?.imageUrl} />}

      <div className="relative min-w-0 flex-1">
        <input
          type="text"
          data-cell
          value={quote.author}
          aria-label={label}
          placeholder={t('quote.settings.author')}
          onChange={(event) => onChange({ author: event.target.value, person: undefined })}
          onKeyDown={enter}
          className={cn(cellStyles, 'h-9', author && !offline && 'h-11 pt-1 pb-5')}
        />

        {author && !offline && (
          <span
            aria-live="polite"
            className="pointer-events-none absolute inset-x-2.5 bottom-1 truncate text-[12px] leading-4 text-muted-foreground"
          >
            {about()}
          </span>
        )}
      </div>

      {author && !offline && (
        <PersonPicker
          author={author}
          person={quote.person ?? found?.entityId ?? (looking ? '' : JUST_A_NAME)}
          onChoose={(person) => onChange({ person })}
        />
      )}
    </div>
  );
}
