import { useLanguage, useT } from '@/lib/i18n';
import { useAlignedNow } from '@/hooks/use-aligned-now';
import { useSetting } from '@/lib/settings';
import { convertTimezone } from '@/utils/date';
import { greetingText } from '@/features/greeting/greeting-text';

export function Greeting({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const language = useLanguage();
  const enabled = useSetting('greeting.enabled');
  const zoom = useSetting('greeting.zoom');
  const timezone = useSetting('app.timezone');
  const settings = {
    defaultGreetingMessage: useSetting('greeting.defaultMessage'),
    events: useSetting('greeting.events'),
    customEvents: useSetting('greeting.customEvents'),
    greetingName: useSetting('greeting.name'),
    birthdayenabled: useSetting('greeting.birthday.enabled'),
    birthday: useSetting('greeting.birthday.date'),
    birthdayage: useSetting('greeting.birthday.showAge'),
  };
  const local = useAlignedNow(60_000);
  const now = timezone && timezone !== 'auto' ? convertTimezone(local, timezone) : local;

  if (!enabled && !preview) return null;

  return (
    <span
      className="greeting m-0 cursor-[initial] font-bold select-none animate-in fade-in duration-1000"
      style={{ fontSize: `${1.6 * (zoom / 100)}em`, ['--shadow-shift' as string]: '0.2rem' }}
    >
      {greetingText(now, settings, t, language)}
    </span>
  );
}

export default Greeting;
