import type { ComponentType, ReactNode } from 'react';
import { MdClose, MdRestartAlt } from 'react-icons/md';
import { Button as LegacyButton } from 'components/Elements';
import { Hint } from 'components/Hint';
import { useT } from 'contexts';

const Button = LegacyButton as ComponentType<{
  type: string;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}>;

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
        <span className="title">
          {t('modals.main.settings.sections.advanced.reset_modal.title')}
        </span>
        <Hint label={cancel}>
          <button
            type="button"
            className="close border-0 font-[inherit]"
            onClick={modalClose}
            aria-label={cancel}
          >
            <MdClose />
          </button>
        </Hint>
      </div>
      <span className="title">{t('modals.main.settings.sections.stats.clear_modal.question')}</span>
      <span className="subtitle">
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
