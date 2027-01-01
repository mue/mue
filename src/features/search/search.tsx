import { cn } from 'cn';
import { MicIcon, SearchIcon } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { glassIconButton } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { useNumberLocale } from '@/hooks/use-number-locale';
import { useT } from '@/lib/i18n';
import { useSetting, useWidgetScope, useZoom } from '@/lib/settings';
import { formatNumber } from '@/utils/format/format-number';

import { search } from '@/features/search/api';
import { sumOf } from '@/features/search/sum';
import { postEvent } from '@/features/stats/api/stats';

type SpeechRecognitionResultEvent = { results: { 0: { 0: { transcript: string } } } };
type SpeechRecognition = {
  start(): void;
  stop(): void;
  onresult: (event: SpeechRecognitionResultEvent) => void;
  onend: () => void;
};

export function Search({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const scope = useWidgetScope();
  const zoom = useZoom('search.zoom');
  const voiceSearch = useSetting('search.voice');
  const searchFocus = useSetting('search.focus');
  const placeholder = useSetting('search.placeholder');
  const button = useSetting('search.button');
  const sums = useSetting('search.sums');
  const newTab = useSetting('search.newTab');
  const locale = useNumberLocale();

  const [answer, setAnswer] = useState<number | null>(null);

  const [listening, setListening] = useState(false);

  const input = useRef<HTMLInputElement>(null);
  const recogniser = useRef<SpeechRecognition>(null);

  useEffect(() => {
    if (searchFocus && !preview) {
      input.current?.focus();
    }
  }, [searchFocus, preview]);

  const submit = (event: FormEvent) => {
    event.preventDefault();

    const text = input.current?.value.trim();

    if (text) {
      postEvent('feature', 'Search');
      search(text, newTab);
    }
  };

  const toggleVoiceSearch = () => {
    if (listening) {
      recogniser.current?.stop();
      return;
    }

    const Recognition = (
      window as unknown as { webkitSpeechRecognition: new () => SpeechRecognition }
    ).webkitSpeechRecognition;

    const recognition = new Recognition();
    let heard = false;

    recognition.onresult = (event) => {
      heard = true;

      if (input.current) {
        input.current.value = event.results[0][0].transcript;
      }
    };

    recognition.onend = () => {
      const text = input.current?.value;

      setListening(false);

      if (!heard || !text) {
        return;
      }

      setTimeout(() => {
        postEvent('feature', 'Voice search');
        search(text, newTab);
      }, 1000);
    };

    recogniser.current = recognition;
    recognition.start();
    setListening(true);
  };

  const label = t('search.widget.label');
  const voice = t(listening ? 'search.widget.stop' : 'search.widget.voice');

  return (
    <div
      className="searchComponents relative flex max-w-full flex-col"
      style={{ zoom: zoom / 100 }}
    >
      <form
        onSubmit={submit}
        data-part="box"
        className="glass page-fade box-border flex h-11 w-[min(300px,calc(100vw-32px))] max-w-full items-center gap-1 px-1.5 transition-shadow duration-150 in-data-sized:w-full focus-within:shadow-[0_0_0_2px_var(--glass-foreground)]"
      >
        {button && (
          <Hint label={label}>
            <button data-part="button" type="submit" aria-label={label} className={glassIconButton}>
              <SearchIcon />
            </button>
          </Hint>
        )}

        <input
          ref={input}
          type="text"
          data-part="input"
          name="search"
          data-widget-menu
          id={!preview && scope === 'search' ? 'searchtext' : undefined}
          aria-label={label}
          placeholder={listening ? t('search.widget.listening') : placeholder || label}
          onChange={sums ? (event) => setAnswer(sumOf(event.target.value)) : undefined}
          className={cn(
            'h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-start text-[16px] text-glass-foreground placeholder:text-glass-muted',
            !button && 'px-2.5',
          )}
        />

        {voiceSearch && (
          <Hint label={voice}>
            <button
              type="button"
              aria-label={voice}
              className={cn(
                glassIconButton,
                listening &&
                  'animate-pulse bg-glass-foreground! text-glass-foreground motion-reduce:animate-none [&>svg]:invert',
              )}
              onClick={toggleVoiceSearch}
            >
              <MicIcon />
            </button>
          </Hint>
        )}
      </form>

      {sums && answer !== null && (
        <output
          data-part="answer"
          className="glass absolute top-full left-0 z-1 mt-2 px-3 py-2 text-[18px] font-semibold tabular-nums"
        >
          = {formatNumber(answer, locale)}
        </output>
      )}
    </div>
  );
}
