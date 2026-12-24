import { Field } from '@mue/ui/field';
import { PlusIcon } from 'lucide-react';
import { useState, type FormEvent, type KeyboardEvent } from 'react';

import { modalFooter, smallModal, subtitleStyle } from '@/components/classes';
import { Text } from '@/components/settings/controls/text';
import { Button } from '@/components/ui/button';
import { ModalHeader } from '@/components/ui/modal-header';
import { useT } from '@/lib/i18n';
import { isValidUrl } from '@/utils/is-valid-url';
import { withProtocol } from '@/utils/with-protocol';

import { addPhotoAPI, isNameTaken } from '@/features/background/api/add-photo-api';
import { givesPhotos } from '@/features/background/api/custom-photo-api';
import { installedToast } from '@/features/marketplace/api/installed-toast';

export function PhotoAPIModal({ onClose }: { onClose: () => void }) {
  const t = useT();

  const [name, setName] = useState('');
  const [url, setURL] = useState('');
  const [error, setError] = useState<{ name?: string; url?: string }>({});
  const [checking, setChecking] = useState(false);

  const nameLabel = t('background.settings.source.photo_api.name');
  const urlLabel = t('background.settings.source.photo_api.url');

  const submit = async (event: Pick<FormEvent, 'preventDefault'>) => {
    event.preventDefault();

    if (checking) {
      return;
    }

    const endpoint = withProtocol(url.trim());

    if (!isValidUrl(endpoint)) {
      setError({ url: t('quicklinks.widget.url_error') });
      return;
    }

    const title = name.trim() || new URL(endpoint).hostname;

    if (isNameTaken(title)) {
      setError({ name: t('background.settings.source.photo_api.duplicate') });
      return;
    }

    setError({});
    setChecking(true);

    const works = await givesPhotos(endpoint);

    setChecking(false);

    if (!works) {
      setError({ url: t('background.settings.source.photo_api.failed') });
      return;
    }

    installedToast(addPhotoAPI(title, endpoint));
    onClose();
  };

  const keyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      void submit(event);
    }
  };

  return (
    <form className={smallModal} onSubmit={submit} onKeyDown={keyDown} noValidate>
      <ModalHeader title={t('background.settings.source.photo_api.title')} onClose={onClose} />

      <p className={`m-0 ${subtitleStyle}`}>
        {t('background.settings.source.photo_api.description')}
      </p>

      <Field label={urlLabel} error={error.url}>
        <Text label={urlLabel} value={url} fullWidth onChange={setURL} placeholder="https://" />
      </Field>

      <Field label={nameLabel} error={error.name}>
        <Text label={nameLabel} value={name} fullWidth onChange={setName} />
      </Field>

      <div className={modalFooter}>
        <Button type="settings" onClick={onClose} label={t('common.actions.cancel')} />

        <Button
          type="primary"
          onClick={submit}
          icon={<PlusIcon />}
          disabled={checking}
          label={
            checking ? t('background.settings.source.photo_api.checking') : t('common.actions.add')
          }
        />
      </div>
    </form>
  );
}
