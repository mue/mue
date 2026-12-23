import { MicIcon, SearchIcon } from 'lucide-react';
import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { browser } from 'wxt/browser';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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

function IconButton({
  label,
  children,
  ...props
}: { label: string; children: ReactNode } & React.ComponentProps<'button'>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button aria-label={label} {...props}>
          {children}
        </button>
      </TooltipTrigger>

      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function Search({ preview = false }: { preview?: boolean }) {
  const t = useT();
  const scope = useWidgetScope();
  const zoom = useSetting('search.zoom');
  const voiceSearch = useSetting('search.voice');
  const searchFocus = useSetting('search.focus');

  const plain = useSetting('app.widgetStyle') === 'legacy';

  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchFocus && !preview) {
      input.current?.focus();
    }
  }, [searchFocus, preview]);

  const buttonClass = plain ? 'glass-button-plain' : 'glass-button';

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

  return (
    <div className="searchComponents flex flex-col" style={{ zoom: zoom / 100 }}>
      <div className="flex animate-in fade-in duration-[2s]">
        <div className="mt-px mr-2.5 flex gap-2.5">
          {voiceSearch && (
            <IconButton
              label={t('search.settings.voice_search')}
              aria-label={t('search.widget.voice')}
              className={buttonClass}
              onClick={startVoiceSearch}
            >
              <MicIcon />
            </IconButton>
          )}
        </div>

        <form
          onSubmit={submit}
          className="flex flex-row justify-start rounded-xl in-data-sized:min-w-0 in-data-sized:flex-1"
        >
          <div className="mt-px mr-2.5 flex gap-2.5">
            <IconButton
              label={t('search.widget.label')}
              aria-label={t('search.widget.label')}
              className={buttonClass}
              type="submit"
            >
              <SearchIcon />
            </IconButton>
          </div>

          <input
            ref={input}
            type="text"
            id={!preview && scope === 'search' ? 'searchtext' : undefined}
            placeholder={t('search.widget.label')}
            className="glass border-none in-data-sized:min-w-0 in-data-sized:flex-1 py-2.5 pr-0 pl-5 text-[1.2rem] outline-none placeholder:text-glass-foreground"
          />
        </form>
      </div>
    </div>
  );
}
