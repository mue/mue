import { MdClose, MdRestartAlt } from 'react-icons/md';
import { Button } from 'components/Elements/Button';
import { Hint } from 'components/Hint';
import { useT } from 'contexts';
import { subtitleStyle, titleStyle } from 'components/classes';

export function ClearModal({
  modalClose,
  resetStats,
}: {
  modalClose: () => void;
  resetStats: () => void;
}) {
  const t = useT();
  const cancel = t('modals.main.settings.sections.advanced.reset_modal.cancel');

  return (
    <div className="smallModal">
      <div className="shareHeader">
        <span className={titleStyle}>
          {t('modals.main.settings.sections.advanced.reset_modal.title')}
        </span>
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
      <span className={titleStyle}>
        {t('modals.main.settings.sections.stats.clear_modal.question')}
      </span>
      <span className={subtitleStyle}>
        {t('modals.main.settings.sections.stats.clear_modal.information')}
      </span>
      <div className="resetFooter">
        <Button type="secondary" onClick={modalClose} icon={<MdClose />} label={cancel} />
        <Button
          type="settings"
          onClick={resetStats}
          icon={<MdRestartAlt />}
          label={t('modals.main.settings.buttons.reset')}
        />
      </div>
    </div>
  );
}

export default ClearModal;
