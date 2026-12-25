import { useZonedNow } from '@/hooks/use-zoned-now';
import { useLanguage, useT } from '@/lib/i18n';
import { useSetting, useZoom } from '@/lib/settings';

import { greetingText } from '@/features/greeting/greeting-text';

export function Greeting({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const language = useLanguage();
  const enabled = useSetting('greeting.enabled');
  const zoom = useZoom('greeting.zoom');

  const settings = {
    defaultGreetingMessage: useSetting('greeting.defaultMessage'),
    messages: useSetting('greeting.messages'),
    events: useSetting('greeting.events'),
    customEvents: useSetting('greeting.customEvents'),
    greetingName: useSetting('greeting.name'),
    birthdayenabled: useSetting('greeting.birthday.enabled'),
    birthday: useSetting('greeting.birthday.date'),
    birthdayage: useSetting('greeting.birthday.showAge'),
  };

  const now = useZonedNow(60_000);

  if (!enabled && !preview) {
    return null;
  }

  return (
    <span
      data-part="text"
      className="greeting m-0 cursor-[initial] font-bold select-none animate-in fade-in [animation-duration:1s]"
      style={{ fontSize: `${1.6 * (zoom / 100)}em`, ['--shadow-shift' as string]: '0.2rem' }}
    >
      {greetingText(now, settings, t, language)}
    </span>
  );
}
