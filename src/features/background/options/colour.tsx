import { MdRefresh } from 'react-icons/md';
import ColorPicker from 'react-best-gradient-color-picker';
import { toast } from 'react-toastify';
import { Action, Content, Row } from '@/components/settings/settings-item';
import { useT } from '@/lib/i18n';
import { schema, setSetting, useSetting } from '@/lib/settings';

const fallback = schema.background.colour;

export function ColourSettings() {
  const t = useT();
  const colour = useSetting('background.colour');
  const change = (value: string) => setSetting('background.colour', value);

  return (
    <Row final>
      <Content title={t('background.settings.source.custom_colour')} />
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
            {t('common.actions.reset')}
          </button>
        </div>
      </Action>
    </Row>
  );
}

export default ColourSettings;
