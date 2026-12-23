import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { useAlignedNow } from '@/hooks/use-aligned-now';
import { useSetting } from '@/lib/settings';
import { convertTimezone } from '@/utils/date';
import { greetingText } from '@/features/greeting/greeting-text';

export function Greeting({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const enabled = useSetting('greeting');
  const zoom = useSetting('zoomGreeting');
  const timezone = useSetting('timezone');
  const settings = {
    defaultGreetingMessage: useSetting('defaultGreetingMessage'),
    events: useSetting('events'),
    customEvents: useSetting('customEvents'),
    greetingName: useSetting('greetingName'),
    birthdayenabled: useSetting('birthdayenabled'),
    birthday: useSetting('birthday'),
    birthdayage: useSetting('birthdayage'),
  };
  const local = useAlignedNow(60_000);
  const now = timezone && timezone !== 'auto' ? convertTimezone(local, timezone) : local;

  if (!enabled && !preview) return null;

  return (
    <span
      className="greeting m-0 cursor-[initial] font-bold select-none animate-in fade-in duration-1000"
      style={{ fontSize: `${1.6 * (zoom / 100)}em`, ['--shadow-shift' as string]: '0.2rem' }}
    >
      {greetingText(now, settings, t, variables.languagecode)}
    </span>
  );
}

export default Greeting;
