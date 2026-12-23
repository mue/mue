import { MicIcon, SearchIcon } from 'lucide-react';
import { useEffect, useRef, type FormEvent } from 'react';
import { browser } from 'wxt/browser';

import { glassIconButton } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { useT } from '@/lib/i18n';
import { useSetting, useWidgetScope } from '@/lib/settings';

import { postEvent } from '@/features/stats/api/stats';

type SpeechRecognitionResultEvent = { results: { 0: { 0: { transcript: string } } } };
type SpeechRecognition = {
  start(): void;
  onresult: (event: SpeechRecognitionResultEvent) => void;
  onend: () => void;
};

function search(text: string) {
  const fallback = () => {
    window.location.href = `https://www.google.com/search?q=${encodeURIComponent(text)}`;
  };

  if (!browser?.search?.query) {
    return fallback();
  }

  browser.search.query({ text, disposition: 'CURRENT_TAB' }).catch((error) => {
    console.error('Search API error:', error);
    fallback();
  });
}

export function Search({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const scope = useWidgetScope();
  const zoom = useSetting('search.zoom');
  const voiceSearch = useSetting('search.voice');
  const searchFocus = useSetting('search.focus');

  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchFocus && !preview) {
      input.current?.focus();
    }
  }, [searchFocus, preview]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    postEvent('feature', 'Search');
    search(input.current?.value || 'mue fast');
  };

  const startVoiceSearch = () => {
    const Recognition = (
      window as unknown as { webkitSpeechRecognition: new () => SpeechRecognition }
    ).webkitSpeechRecognition;

    const recognition = new Recognition();

    recognition.onresult = (event) => {
      if (input.current) {
        input.current.value = event.results[0][0].transcript;
      }
    };

    recognition.onend = () => {
      const text = input.current?.value;

      if (!text) {
        return;
      }

      setTimeout(() => {
        postEvent('feature', 'Voice search');
        search(text);
      }, 1000);
    };

    recognition.start();
  };

  const label = t('search.widget.label');

  return (
    <div className="searchComponents flex max-w-full flex-col" style={{ zoom: zoom / 100 }}>
      <form
        onSubmit={submit}
        className="glass page-fade box-border flex h-11 w-[min(300px,calc(100vw-32px))] max-w-full items-center gap-1 px-1.5 transition-shadow duration-150 in-data-sized:w-full focus-within:shadow-[0_0_0_2px_var(--glass-foreground)]"
      >
        <Hint label={label}>
          <button type="submit" aria-label={label} className={glassIconButton}>
            <SearchIcon />
          </button>
        </Hint>

        <input
          ref={input}
          type="text"
          id={!preview && scope === 'search' ? 'searchtext' : undefined}
          aria-label={label}
          placeholder={label}
          className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-start text-[16px] text-glass-foreground placeholder:text-glass-muted"
        />

        {voiceSearch && (
          <Hint label={t('search.settings.voice_search')}>
            <button
              type="button"
              aria-label={t('search.widget.voice')}
              className={glassIconButton}
              onClick={startVoiceSearch}
            >
              <MicIcon />
            </button>
          </Hint>
        )}
      </form>
    </div>
  );
}
