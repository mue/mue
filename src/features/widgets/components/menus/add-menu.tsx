import { cn } from 'cn';
import { ChevronRightIcon, LayoutGridIcon, PlusIcon } from 'lucide-react';
import { ContextMenu } from 'radix-ui';
import { createElement, Fragment, type KeyboardEvent } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';

import { NamedIcon } from '@/features/custom/components/recipe-icon';
import { stepInGrid, type Step } from '@/features/widgets/api/grid-step';
import {
  menuContent,
  menuEntry,
  menuSeparator,
} from '@/features/widgets/components/menus/menu-classes';
import { MenuTrail } from '@/features/widgets/components/menus/menu-trail';
import { useWidgetChoices, type WidgetChoice } from '@/features/widgets/registry/widget-types';

const SMALL_SCREEN = 640;
const OVERLAP = 72;

const STEPS: Record<string, Step> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};

const tile = cn(
  menuEntry,
  'min-h-15 min-w-0 flex-col justify-center gap-1.5 px-0.5 py-2 text-center text-[12px] leading-tight [&_svg]:size-5',
);

function moveInGrid(event: KeyboardEvent<HTMLElement>) {
  const step = STEPS[event.key];

  if (!step) {
    return;
  }

  const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const focused = items.indexOf(document.activeElement as HTMLElement);

  const next = stepInGrid(
    items.map((item) => item.getBoundingClientRect()),
    focused,
    step,
  );

  if (next !== null) {
    event.preventDefault();
    event.stopPropagation();
    items[next]?.focus();
  }
}

export function AddMenu({ onAdd }: { onAdd: (choice: WidgetChoice) => void }) {
  const t = useT();
  const groups = useWidgetChoices();

  return (
    <ContextMenu.Sub>
      <ContextMenu.SubTrigger className={cn(menuEntry, 'data-[state=open]:bg-secondary')}>
        <PlusIcon />
        {t('widgets.settings.add')}
        <ChevronRightIcon className="ms-auto text-muted-foreground rtl:rotate-180" />
      </ContextMenu.SubTrigger>

      <ContextMenu.Portal>
        <ContextMenu.SubContent
          className={cn(
            menuContent,
            'w-[min(348px,var(--radix-context-menu-content-available-width))] min-w-40',
          )}
          collisionPadding={8}
          sideOffset={window.innerWidth < SMALL_SCREEN ? -OVERLAP : 0}
          onKeyDownCapture={moveInGrid}
        >
          <MenuTrail />
          {groups.map(({ category, choices }, index) => (
            <Fragment key={category}>
              {index > 0 && <ContextMenu.Separator className={menuSeparator} />}

              <ContextMenu.Group
                aria-label={t(`widgets.settings.filters.${category}`)}
                className="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))]"
              >
                {choices.map((choice) => (
                  <ContextMenu.Item key={choice.id} className={tile} onSelect={() => onAdd(choice)}>
                    {choice.recipe ? (
                      <NamedIcon name={choice.recipeIcon} />
                    ) : (
                      createElement(choice.icon)
                    )}

                    <span className="line-clamp-2 max-w-full wrap-break-word">
                      {choice.name ?? t(choice.title)}
                    </span>
                  </ContextMenu.Item>
                ))}
              </ContextMenu.Group>
            </Fragment>
          ))}

          <ContextMenu.Separator className={menuSeparator} />

          <ContextMenu.Item
            className={menuEntry}
            onSelect={() => navigate('/settings/widgets/add')}
          >
            <LayoutGridIcon />
            {t('widgets.settings.more')}
          </ContextMenu.Item>
        </ContextMenu.SubContent>
      </ContextMenu.Portal>
    </ContextMenu.Sub>
  );
}
