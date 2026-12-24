import { EyeIcon, EyeOffIcon } from 'lucide-react';

import { emptyItems, panelRows } from '@/components/classes';
import { Header } from '@/components/settings/header';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/i18n';
import { getSetting, useSetting } from '@/lib/settings';

import { showQuotesAgain } from '@/features/quote/api/hidden-quotes';

export function HiddenQuotes() {
  const t = useT();
  const hidden = useSetting('quote.exclude');

  return (
    <>
      <Header title={t('quote.settings.hidden.title')}>
        {hidden.length > 1 && (
          <Button
            onClick={() => showQuotesAgain(getSetting('quote.exclude'))}
            icon={<EyeIcon />}
            label={t('background.settings.hidden.show_all')}
          />
        )}
      </Header>

      {hidden.length > 0 ? (
        <ul className={panelRows}>
          {hidden.toReversed().map((quote) => (
            <li key={quote} className="flex items-center gap-4 px-4 py-3">
              <span className="line-clamp-2 min-w-0 flex-1 text-[14px] leading-snug">{quote}</span>

              <Button
                onClick={() => showQuotesAgain([quote])}
                label={t('background.settings.hidden.show_again')}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          className={emptyItems}
          icon={<EyeOffIcon />}
          title={t('quote.settings.hidden.empty')}
        />
      )}
    </>
  );
}
