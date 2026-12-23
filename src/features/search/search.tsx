import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { MdMic, MdSearch } from 'react-icons/md';
import { browser } from 'wxt/browser';

import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { useSetting } from '@/lib/settings';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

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
  if (!browser?.search?.query) return fallback();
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
  const voiceSearch = useSetting('voiceSearch');
  const searchFocus = useSetting('searchFocus');
  const plain = useSetting('widgetStyle') === 'legacy';
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchFocus && !preview) input.current?.focus();
  }, [searchFocus, preview]);

  const buttonClass = plain ? 'glass-button-plain' : 'glass-button';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    variables.stats.postEvent('feature', 'Search');
    search(input.current?.value || 'mue fast');
  };

  const startVoiceSearch = () => {
    const Recognition = (
      window as unknown as { webkitSpeechRecognition: new () => SpeechRecognition }
    ).webkitSpeechRecognition;
    const recognition = new Recognition();
    recognition.onresult = (event) => {
      if (input.current) input.current.value = event.results[0][0].transcript;
    };
    recognition.onend = () => {
      const text = input.current?.value;
      if (!text) return;
      setTimeout(() => {
        variables.stats.postEvent('feature', 'Voice search');
        search(text);
      }, 1000);
    };
    recognition.start();
  };

  return (
    <div className={`searchComponents flex flex-col ${preview ? '' : 'absolute top-4 left-4'}`}>
      <div className="flex animate-in fade-in duration-[2s]">
        <div className="mt-px mr-2.5 flex gap-2.5">
          {voiceSearch && (
            <IconButton
              label={t('modals.main.settings.sections.search.voice_search')}
              aria-label={t('common.microphone_search')}
              className={buttonClass}
              onClick={startVoiceSearch}
            >
              <MdMic />
            </IconButton>
          )}
        </div>
        <form onSubmit={submit} className="flex flex-row justify-start rounded-xl">
          <div className="mt-px mr-2.5 flex gap-2.5">
            <IconButton
              label={t('widgets.search')}
              aria-label={t('common.search_label')}
              className={buttonClass}
              type="submit"
            >
              <MdSearch />
            </IconButton>
          </div>
          <input
            ref={input}
            type="text"
            id={preview ? undefined : 'searchtext'}
            placeholder={t('widgets.search')}
            className="glass border-none py-2.5 pr-0 pl-5 text-[1.2rem] outline-none placeholder:text-glass-foreground"
          />
        </form>
      </div>
    </div>
  );
}

export default Search;
