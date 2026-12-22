import { MdClose } from 'react-icons/md';
import { Hint } from 'components/Hint';
import { useT } from 'contexts';

export function SideloadFailedModal({
  modalClose,
  reason,
}: {
  modalClose: () => void;
  reason: string;
}) {
  const t = useT();
  const cancel = t('modals.main.settings.sections.advanced.reset_modal.cancel');

  return (
    <div className="smallModal">
      <div className="shareHeader">
        <span className="title">{t('modals.main.error_boundary.title')}</span>
        <Hint label={cancel}>
          <button
            type="button"
            className="close border-0 bg-transparent text-inherit [font:inherit]"
            onClick={modalClose}
            aria-label={cancel}
          >
            <MdClose />
          </button>
        </Hint>
      </div>
      <span>{t('modals.main.addons.sideload.failed')}</span>
      <span className="subtitle">{reason}</span>
    </div>
  );
}

export default SideloadFailedModal;
