import { useState } from 'react';
import { MdClose, MdOutlineAddLink } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { modalFooter, modalHeader, smallModal, titleStyle } from '@/components/classes';

export function isImageURL(value: string) {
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
    if (!isImageURL(url)) return setError(true);
    onAdd(url.trim());
  };

  return (
    <form className={smallModal} onSubmit={submit} noValidate>
      <div className={modalHeader}>
        <span className={titleStyle}>
          {t('modals.main.settings.sections.background.source.add_url')}
        </span>
        <button
          type="button"
          className="grid cursor-pointer place-items-center rounded-[12px] border-none bg-transparent p-[0.5em] text-glass-foreground outline-none transition duration-500 hover:bg-modal-active [&_svg]:text-[2em]"
          onClick={onCancel}
          aria-label={t('modals.main.settings.buttons.cancel')}
        >
          <MdClose />
        </button>
      </div>
      <div className="flex flex-col gap-2 p-5">
        <label
          htmlFor="background-url"
          className="text-[12px] font-medium tracking-[0.5px] text-glass-muted uppercase"
        >
          {t('modals.main.settings.sections.background.source.image_url')}
        </label>
        <input
          id="background-url"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={url}
          aria-invalid={error}
          aria-describedby={error ? 'background-url-error' : undefined}
          onChange={(event) => {
            setURL(event.target.value);
            setError(false);
          }}
          autoFocus
          className="rounded-[8px] border border-solid border-modal-active bg-background px-4 py-3 text-[14px] text-glass-foreground transition-all duration-200 focus:border-[#ff5c25] focus:shadow-[0_0_0_3px_rgb(255_92_37/10%)] aria-invalid:border-[#ff4757]"
        />
        {error && (
          <span id="background-url-error" role="alert" className="text-[13px] text-[#ff4757]">
            {t('widgets.quicklinks.url_error')}
          </span>
        )}
      </div>
      <div className={modalFooter}>
        <Button
          type="settings"
          onClick={onCancel}
          label={t('modals.main.settings.buttons.cancel')}
        />
        <Button
          type="settings"
          onClick={submit}
          icon={<MdOutlineAddLink />}
          label={t('modals.main.settings.sections.background.source.add_url')}
        />
      </div>
    </form>
  );
}

export default CustomURLModal;
