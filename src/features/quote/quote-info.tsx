import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useDebounce } from 'use-debounce';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { useSetting, useZoom } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

import {
  getAuthorData,
  knownAuthor,
  withAuthor,
  type QuoteData,
} from '@/features/quote/api/quote-loader';
import { AuthorInfo, AuthorInfoLegacy } from '@/features/quote/components/author-info';
import { InfoPopover } from '@/features/quote/components/info-popover';
import { useFollowedQuote } from '@/features/quote/hooks/use-followed-quote';
import { quoteSlot, quoteState } from '@/features/quote/state';
import { useEditorRoute } from '@/features/widgets/editor/route';

const NOTHING: QuoteData = {};

const useLegacy = () => useSetting('app.widgetStyle') === 'legacy';

function InfoPreview() {
  const t = useT();
  const legacy = useLegacy();
  const quote = { author: t('quote.settings.sample.author') };

  return legacy ? <AuthorInfoLegacy quote={quote} /> : <AuthorInfo quote={quote} />;
}

function LiveInfo({ id }: { id: string }) {
  const current = useStore(quoteState, (state) => quoteSlot(state, id).current) ?? NOTHING;
  const image = useSetting('quoteInfo.image');
  const link = useSetting('quoteInfo.link');
  const zoom = useZoom('quoteInfo.zoom');
  const legacy = useLegacy();

  const { open: editing } = useEditorRoute();
  const maximised = useStore(uiStore, (state) => state.maximised);

  const [open, setOpen] = useState(false);

  const name = current.realAuthor || current.author || '';
  const { person } = current;
  const [settledName] = useDebounce(name, 500);
  const lookupName = knownAuthor(name, person) ? name : settledName;
  const wanted = Boolean(current.needsAuthorData && (image || open));

  const { data: author, isPaused } = useQuery({
    queryKey: ['quote', 'author', lookupName, person],
    queryFn: () => getAuthorData(lookupName, person),
    enabled: Boolean(wanted && lookupName),
    initialData: () => knownAuthor(lookupName, person),
    staleTime: Infinity,
  });

  const found = lookupName === name ? author : undefined;
  const loading = wanted && Boolean(name) && !found && !isPaused;

  const details = withAuthor(current, found);
  const quote = link ? details : { ...details, authorlink: null };

  if (quote.noQuote || !quote.author) {
    return null;
  }

  if (legacy) {
    return <AuthorInfoLegacy quote={quote} zoom={zoom} />;
  }

  return (
    <AuthorInfo
      quote={quote}
      zoom={zoom}
      open={open && !editing && !maximised}
      onOpenChange={setOpen}
    >
      <InfoPopover id={id} quote={quote} loading={loading} />
    </AuthorInfo>
  );
}

function FollowedInfo() {
  const id = useFollowedQuote();

  return id === null ? null : <LiveInfo id={id} />;
}

export function QuoteInfo({ preview = false }: { preview?: boolean }) {
  return preview ? <InfoPreview /> : <FollowedInfo />;
}
