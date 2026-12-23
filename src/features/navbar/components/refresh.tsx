import { MdRefresh } from 'react-icons/md';
import { useT } from '@/lib/i18n/translation-context';
import { useSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import { NavbarButton } from '@/features/navbar/components/navbar-button';

function refresh(option: string) {
  if (option === 'background' || option === 'quotebackground') {
    if (option === 'quotebackground') EventBus.emit('refresh', 'quoterefresh');
    return EventBus.emit('refresh', 'backgroundrefresh');
  }
  if (option === 'quote') return EventBus.emit('refresh', 'quoterefresh');
  window.location.reload();
}

export function Refresh() {
  const t = useT();
  const option = useSetting('refreshOption');
  const language = useSetting('language');
  const quote = t('modals.main.settings.sections.quote.title');
  const background = t('modals.main.settings.sections.background.title');
  const subtitle =
    option === 'background'
      ? background
      : option === 'quote'
        ? quote
        : option === 'quotebackground'
          ? new Intl.ListFormat(language.replace(/_/g, '-') || 'en-GB', {
              style: 'long',
              type: 'conjunction',
            }).format([quote, background])
          : t('modals.main.settings.sections.appearance.navbar.refresh_options.page');

  return (
    <NavbarButton
      label={t('widgets.navbar.tooltips.refresh')}
      subtitle={subtitle}
      onClick={() => refresh(option)}
    >
      <MdRefresh className="refreshicon topicons" />
    </NavbarButton>
  );
}
