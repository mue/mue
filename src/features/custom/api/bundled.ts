import type { Recipe } from '@mue/widget-kit/recipe';

import { getLanguage, t } from '@/lib/i18n';

import type { MarketplaceItem } from '@/features/marketplace/types';

const AUTHOR = 'Mue';

type Bundled = MarketplaceItem & { id: string; recipe: Recipe };

const pack = (id: string, name: string, description: string, icon: string, recipe: Recipe) => {
  return { id, name, description, icon, recipe, type: 'widget', author: AUTHOR } as Bundled;
};

const focus = () => {
  return pack(
    'mue-focus',
    t('custom.bundled.focus.name'),
    t('custom.bundled.focus.description'),
    'star',
    {
      v: 1,
      card: 'plain',
      options: [
        {
          key: 'question',
          type: 'text',
          label: t('custom.bundled.focus.option'),
          default: t('custom.bundled.focus.question'),
        },
      ],
      saved: { focus: { type: 'text', reset: 'day' }, done: { type: 'switch', reset: 'day' } },
      view: {
        stack: [
          {
            input: 'focus',
            label: '{options.question}',
            size: 'large',
            unless: '{saved.focus}',
          },
          { label: t('custom.bundled.focus.today'), when: '{saved.focus}' },
          {
            row: [
              { check: 'done', text: '{saved.focus}' },
              { button: t('custom.bundled.focus.clear'), save: 'focus', icon: 'x' },
            ],
            when: '{saved.focus}',
          },
        ],
        align: 'center',
      },
    },
  );
};

const habit = () => {
  return pack(
    'mue-habit',
    t('custom.bundled.habit.name'),
    t('custom.bundled.habit.description'),
    'check',
    {
      v: 1,
      options: [
        {
          key: 'habit',
          type: 'text',
          label: t('custom.bundled.habit.option'),
          default: t('custom.bundled.habit.example'),
        },
      ],
      saved: { days: { type: 'list' } },
      view: [
        {
          row: [
            { text: '{options.habit}', bold: true },
            {
              badge: t('custom.bundled.habit.streak', { days: '{saved.days | streak}' }),
              tone: 'good',
              when: '{saved.days | streak}',
            },
          ],
          align: 'spread',
        },
        {
          list: {
            stack: [
              { label: '{item | date:weekday-short}' },
              { check: 'days', value: '{item}', text: '{item | date:weekday}', hidden: true },
            ],
            gap: 'small',
            align: 'center',
          },
          each: '{now | days:7}',
          across: true,
          gap: 'small',
        },
      ],
    },
  );
};

const water = () => {
  const options = [
    {
      key: 'goal',
      type: 'number',
      label: t('custom.bundled.water.option'),
      min: 1,
      max: 30,
      default: 8,
    },
  ] as Recipe['options'];

  return pack(
    'mue-water',
    t('custom.bundled.water.name'),
    t('custom.bundled.water.description'),
    'droplets',
    {
      v: 1,
      options,
      saved: { glasses: { type: 'number', reset: 'day' } },
      view: [
        { value: '{saved.glasses} / {options.goal}' },
        {
          progress: '{saved.glasses | divide:options.goal | times:100}',
          label: t('custom.bundled.water.today'),
        },
        {
          row: [
            { button: t('custom.bundled.water.add'), save: 'glasses', add: 1 },
            {
              button: t('custom.bundled.water.remove'),
              save: 'glasses',
              add: -1,
              when: '{saved.glasses | above:0}',
            },
          ],
        },
      ],
    },
  );
};

const checklist = () => {
  return pack(
    'mue-checklist',
    t('custom.bundled.checklist.name'),
    t('custom.bundled.checklist.description'),
    'check',
    {
      v: 1,
      options: [
        {
          key: 'things',
          type: 'list',
          label: t('custom.bundled.checklist.option'),
          hint: t('custom.bundled.checklist.hint'),
          default: t('custom.bundled.checklist.example').split('\n'),
        },
      ],
      saved: { done: { type: 'list', reset: 'day' } },
      view: {
        list: { check: 'done', value: '{item}', text: '{item}' },
        each: '{options.things}',
        max: 20,
        empty: t('custom.bundled.checklist.empty'),
      },
    },
  );
};

let known: { language: string; packs: Bundled[] } | undefined;

export function bundledPacks() {
  const language = getLanguage();

  if (known?.language !== language) {
    known = { language, packs: [focus(), habit(), water(), checklist()] };
  }

  return known!.packs;
}
