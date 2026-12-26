import { Field } from '@mue/ui/field';
import { Input } from '@mue/ui/input';
import { Link2Icon } from 'lucide-react';
import { useState } from 'react';

import { modalFooter, smallModal } from '@/components/classes';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';

function isImageURL(value: string) {
  try {
    const url = new URL(value.trim());

    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

type Props = { onAdd: (url: string) => void; onCancel: () => void };

export function CustomURLModal({ onAdd, onCancel }: Props) {
  const t = useT();

  const [url, setURL] = useState('');
  const [error, setError] = useState(false);

  const submit = (event: { preventDefault(): void }) => {
    event.preventDefault();

    if (!isImageURL(url)) {
      return setError(true);
    }

    onAdd(url.trim());
  };

  return (
    <form className={smallModal} onSubmit={submit} noValidate>
      <ModalHeader title={t('background.settings.source.add_url')} onClose={onCancel} />

      <Field
        label={t('background.settings.source.image_url')}
        error={error && t('quicklinks.widget.url_error')}
      >
        <Input
          type="url"
          inputMode="url"
          placeholder="https://"
          value={url}
          onChange={(event) => {
            setURL(event.target.value);
            setError(false);
          }}
          autoFocus
        />
      </Field>

      <div className={modalFooter}>
        <Button onClick={onCancel} label={t('common.actions.cancel')} />

        <Button
          type="primary"
          onClick={submit}
          icon={<Link2Icon />}
          label={t('background.settings.source.add_url')}
        />
      </div>
    </form>
  );
}
