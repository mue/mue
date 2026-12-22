import { MdClose, MdRestartAlt } from 'react-icons/md';
import { Button } from 'components/Elements/Button';
import { Hint } from 'components/Hint';
import variables from 'config/variables';
import { useT } from 'contexts';
import { setDefaultSettings } from 'utils/settings';

const section = 'modals.main.settings.sections.advanced.reset_modal';

export function ResetModal({ modalClose }: { modalClose: () => void }) {
  const t = useT();
  const cancel = t(`${section}.cancel`);

  const reset = () => {
    variables.stats.postEvent('setting', 'Reset');
    setDefaultSettings('reset');
    window.location.reload();
  };

  return (
    <div className="smallModal">
      <div className="shareHeader">
        <span className="title">{t(`${section}.title`)}</span>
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
      <span className="title">{t(`${section}.question`)}</span>
      <span className="subtitle">{t(`${section}.information`)}</span>
      <div className="resetFooter">
        <Button type="secondary" onClick={modalClose} icon={<MdClose />} label={cancel} />
        <Button
          type="settings"
          onClick={reset}
          icon={<MdRestartAlt />}
          label={t('modals.main.settings.buttons.reset')}
        />
      </div>
    </div>
  );
}

export default ResetModal;
