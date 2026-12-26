import type { ClipboardEvent } from 'react';
import { toast } from 'sonner';

import { Group } from '@/components/settings/group';
import { TextCell, TextRow } from '@/components/settings/text-rows';
import { useRows } from '@/hooks/use-rows';
import { useT } from '@/lib/i18n';
import { getSetting, useSetting, useSettingActions, useWidgetScope } from '@/lib/settings';

import { editShownQuote } from '@/features/quote/api/quote-loader';
import { splitQuotes } from '@/features/quote/api/split-quotes';
import { AuthorCell } from '@/features/quote/options/author-cell';
import type { CustomQuote } from '@/features/quote/settings';

const BLANK: CustomQuote = { quote: '', author: '' };
const SHOWN_FOR = 10_000;

const columns =
  'grid grid-cols-[minmax(0,1fr)_minmax(0,280px)] gap-1 in-data-compact:grid-cols-1 max-md:grid-cols-1';

const isBlank = ({ quote, author }: CustomQuote) => !quote.trim() && !author.trim();

export function CustomQuotes() {
  const t = useT();
  const scope = useWidgetScope();
  const { setSetting } = useSettingActions();
  const saved = useSetting('quote.custom');

  const { list, rows, focus, edit, replace, remove, isLast } = useRows({
    saved,
    read: () => getSetting('quote.custom', scope),
    blank: BLANK,
    isBlank,
    save: (next) => setSetting('quote.custom', next),
  });

  const change = (index: number, changes: Partial<CustomQuote>) => {
    const previous = rows[index]!;
    const next = { ...previous, ...changes };

    edit(index, next);
    editShownQuote(scope, previous, next);
  };

  const paste = (event: ClipboardEvent, index: number) => {
    const text = event.clipboardData.getData('text/plain');
    const quotes = splitQuotes(text);
    const previous = rows[index]!;

    if (previous.quote.trim() || quotes.length < 2) {
      return;
    }

    event.preventDefault();
    replace(index, 1, quotes);
    editShownQuote(scope, previous, quotes[0]!);
    focus(index + quotes.length);

    toast(t('quote.settings.pasted', { count: quotes.length }), {
      duration: SHOWN_FOR,
      action: {
        label: t('quote.settings.keep_as_one'),
        onClick: () => {
          const whole = { quote: text.trim(), author: '' };

          replace(index, quotes.length, [whole]);
          editShownQuote(scope, quotes[0]!, whole);
          focus(index);
        },
      },
    });
  };

  return (
    <Group>
      <div
        aria-hidden
        className="flex gap-1 px-1.5 py-2 text-[12px] text-muted-foreground in-data-compact:hidden max-md:hidden"
      >
        <div className={`${columns} flex-1 *:px-2.5`}>
          <span>{t('quote.settings.title')}</span>
          <span>{t('quote.settings.author')}</span>
        </div>

        <span className="w-8" />
      </div>

      <ul ref={list} className="m-0 list-none divide-y divide-border p-0">
        {rows.map((quote, index) => (
          <TextRow
            key={index}
            last={isLast(index)}
            onRemove={() =>
              remove(index, t('quote.settings.removed'), (row, back) =>
                back ? editShownQuote(scope, BLANK, row) : editShownQuote(scope, row, BLANK),
              )
            }
          >
            <div className={`${columns} flex-1 items-center`}>
              <TextCell
                value={quote.quote}
                aria-label={t('quote.settings.title')}
                placeholder={t('quote.settings.placeholder')}
                onChange={(event) => change(index, { quote: event.target.value })}
                onPaste={(event) => paste(event, index)}
                onEnter={() => focus(index, 1)}
              />

              <AuthorCell
                quote={quote}
                label={t('quote.settings.author')}
                onChange={(changes) => change(index, changes)}
                onEnter={() => focus(index + 1)}
              />
            </div>
          </TextRow>
        ))}
      </ul>
    </Group>
  );
}
