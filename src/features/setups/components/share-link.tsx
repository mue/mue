import { popStyles } from '@mue/ui/motion';
import { cn } from 'cn';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { field } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';

import { postEvent } from '@/features/stats/api/stats';

const COPIED_DURATION = 2500;

export function ShareLink({ link, error }: { link: string; error: string | null }) {
  const t = useT();

  const [copied, setCopied] = useState('');
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const isCopied = link !== '' && copied === link;
  const message = error ?? (failed ? t('setups.share.copy_failed') : null);

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timer = setTimeout(() => setCopied(''), COPIED_DURATION);

    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setFailed(false);
      setCopied(link);
      postEvent('marketplace', 'Setup shared');
    } catch {
      setFailed(true);
      input.current?.select();
    }
  };

  return (
    <>
      <div className="flex gap-2">
        <input
          ref={input}
          type="text"
          readOnly
          value={link}
          aria-label={t('setups.share.link')}
          onFocus={(event) => event.target.select()}
          className={cn(field, 'min-w-0 flex-1 truncate text-muted-foreground')}
        />

        <Button
          type="primary"
          disabled={!link}
          onClick={copy}
          icon={isCopied ? <CheckIcon className={popStyles} /> : <CopyIcon />}
          label={t(isCopied ? 'setups.share.copied' : 'setups.share.copy')}
        />
      </div>

      <span role="status" className="sr-only">
        {isCopied && t('setups.share.copied')}
      </span>

      {message && (
        <span role="alert" className="text-[13px] text-destructive">
          {message}
        </span>
      )}
    </>
  );
}
