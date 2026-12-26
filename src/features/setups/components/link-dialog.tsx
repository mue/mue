import { Field } from '@mue/ui/field';
import { Input } from '@mue/ui/input';
import { readShare, ShareError, type ShareErrorCode } from '@mue/widget-kit/link';
import { kindOf, type Dropped } from '@mue/widget-kit/setup';
import { cn } from 'cn';
import { ArrowRightIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { modalFooter, smallModal, subtitleStyle } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT, type TranslationKey } from '@/lib/i18n';
import { setSetupDialog } from '@/lib/ui';

import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { cleanSetup } from '@/features/setups/api/read/clean';
import type { SetupDialog } from '@/features/setups/dialog';

const ERRORS: Record<ShareErrorCode, TranslationKey> = {
  empty: 'setups.link.errors.empty',
  'not-a-link': 'setups.link.errors.not_a_link',
  'too-long': 'setups.link.errors.too_long',
  'too-big': 'setups.link.errors.too_big',
  newer: 'setups.link.errors.newer',
  broken: 'setups.link.errors.broken',
};

export const shareErrorKey = (error: unknown) => {
  return ERRORS[error instanceof ShareError ? error.code : 'broken'];
};

const LOST: Dropped = { path: 'widgets', reason: 'unsafe' };

type Result = { dialog: SetupDialog } | { error: TranslationKey };

export function readLink(text: string, unnamed: string): Result {
  try {
    const read = readShare(text, setupDefinitions);
    const { value: setup, lost } = cleanSetup(read.setup);
    const dropped = lost ? [...read.dropped, LOST] : read.dropped;
    const { name, widgets = [] } = setup;

    switch (kindOf(setup)) {
      case 'page': {
        const pack = { name: name ?? unnamed, type: 'settings', setup, sideload: true };

        return { dialog: { kind: 'use', pack, setup, dropped } };
      }
      case 'widgets':
        return { dialog: { kind: 'add', widgets, name, dropped } };
      default:
        return { error: 'setups.link.nothing' };
    }
  } catch (error) {
    return { error: shareErrorKey(error) };
  }
}

type Props = { error?: TranslationKey; onClose: () => void };

export function LinkDialog({ error: first, onClose }: Props) {
  const t = useT();

  const [link, setLink] = useState('');
  const [error, setError] = useState(first ?? null);

  const open = (value: string) => {
    const result = readLink(value, t('setups.shared_setup'));

    if ('dialog' in result) {
      setSetupDialog(result.dialog);
    } else {
      setError(result.error);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    open(link);
  };

  return (
    <form className={cn(smallModal, 'w-[440px]')} onSubmit={submit}>
      <ModalHeader title={t('setups.link.title')} onClose={onClose} />
      <span className={subtitleStyle}>{t('setups.link.description')}</span>

      <Field label={t('setups.link.label')} error={error && t(error)}>
        <Input
          type="text"
          value={link}
          placeholder={t('setups.link.placeholder')}
          onPaste={(event) => {
            const pasted = event.clipboardData.getData('text').trim();

            if (!link && pasted) {
              event.preventDefault();
              setLink(pasted);
              open(pasted);
            }
          }}
          onChange={(event) => {
            setLink(event.target.value);
            setError(null);
          }}
        />
      </Field>

      <div className={modalFooter}>
        <Button onClick={onClose} label={t('common.actions.cancel')} />

        <Button
          type="primary"
          disabled={!link.trim()}
          onClick={() => open(link)}
          icon={<ArrowRightIcon />}
          iconPlacement="right"
          label={t('common.actions.continue')}
        />
      </div>
    </form>
  );
}
