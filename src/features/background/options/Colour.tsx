import { MdRefresh } from 'react-icons/md';
import ColorPicker from 'react-best-gradient-color-picker';
import { toast } from 'react-toastify';
import { Action, Content, Row } from 'components/Layout/Settings/Item';
import { useT } from 'contexts';
import { setRawSetting, useRawSetting } from 'lib/settings';
import EventBus from 'utils/eventbus';
import '../scss/_colourpicker.scss';

const fallback = 'rgba(0, 0, 0, 100)';

export function ColourSettings() {
  const t = useT();
  const colour = useRawSetting('customBackgroundColour') || fallback;

  const change = (value: string) => {
    setRawSetting('customBackgroundColour', value);
    EventBus.emit('refresh', 'background');
  };

  return (
    <Row final>
      <Content title={t('modals.main.settings.sections.background.source.custom_colour')} />
      <Action>
        <ColorPicker
          value={colour}
          onChange={change}
          hideEyeDrop
          hideColorGuide
          hidePresets
          hideAdvancedSliders={false}
          hideColorTypeBtns={false}
          hideInputType={false}
          height={147}
        />
        <div className="mt-3">
          <button
            type="button"
            onClick={() => {
              change(fallback);
              toast(t('toasts.reset'));
            }}
            className="flex cursor-pointer items-center gap-[15px] rounded-[8px] border-0 bg-modal-secondary px-3 py-2 font-[inherit] text-[14px] text-[#ff5c25] transition-all duration-200 hover:-translate-y-px hover:bg-(--glass-button-hover) [&_svg]:text-[16px]"
          >
            <MdRefresh />
            {t('modals.main.settings.buttons.reset')}
          </button>
        </div>
      </Action>
    </Row>
  );
}

export default ColourSettings;
