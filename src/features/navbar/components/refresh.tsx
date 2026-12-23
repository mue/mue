import { RefreshCwIcon } from 'lucide-react';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { requestNewBackground, requestNewQuote } from '@/lib/ui';

import { NavbarButton } from '@/features/navbar/components/navbar-button';

function refresh(option: string) {
  if (option === 'background' || option === 'quotebackground') {
    if (option === 'quotebackground') {
      requestNewQuote();
    }

    return requestNewBackground();
  }

  if (option === 'quote') {
    return requestNewQuote();
  }

  window.location.reload();
}

export function Refresh() {
  const t = useT();
  const option = useSetting('navbar.refreshOption');
  const language = useSetting('app.language');

  const quote = t('quote.settings.title');
  const background = t('background.settings.title');

  const subtitle =
    option === 'background'
      ? background
      : option === 'quote'
        ? quote
        : option === 'quotebackground'
          ? new Intl.ListFormat(language, {
              style: 'long',
              type: 'conjunction',
            }).format([quote, background])
          : t('navbar.settings.refresh.options.page');

  return (
    <NavbarButton
      label={t('navbar.widget.refresh')}
      subtitle={subtitle}
      onClick={() => refresh(option)}
    >
      <RefreshCwIcon className="refreshicon topicons" />
    </NavbarButton>
  );
}
