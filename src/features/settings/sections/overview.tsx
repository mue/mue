import { Sortable, useSortableItem } from '@/components/ui/sortable';
import { MdOutlineDragIndicator } from 'react-icons/md';
import { postEvent } from '@/features/stats/api/stats';
import { useT, type TranslationKey } from '@/lib/i18n';
import { setSetting, useSetting } from '@/lib/settings';
import { WidgetPreview } from '@/features/settings/sections/overview-preview';
import { mainTitleStyle, titleStyle } from '@/components/classes';
import { settingsSectionKey } from '@/features/main-modal/tab-config';

function Item({ id }: { id: string }) {
  const t = useT();
  const { item, handle } = useSortableItem(id);

  return (
    <li
      {...item}
      {...handle}
      className="z-999! mb-2.5 flex w-[200px] cursor-move items-center justify-between rounded-[12px] bg-modal-secondary p-[15px] text-[1.325rem] text-glass-foreground! shadow-[0_0_0_1px_var(--glass-ring)] hover:bg-modal-active! [&_svg]:text-[1.3rem] [&_svg]:text-glass-muted"
    >
      {t(`${settingsSectionKey(id)}.title` as TranslationKey)}
      <MdOutlineDragIndicator />
    </li>
  );
}

export function Overview() {
  const t = useT();
  const order = useSetting('app.widgetOrder');
  const enabled: Record<string, boolean> = {
    greeting: useSetting('greeting.enabled'),
    time: useSetting('time.enabled'),
    quicklinks: useSetting('quicklinks.enabled'),
    quote: useSetting('quote.enabled'),
    date: useSetting('date.enabled'),
    message: useSetting('message.enabled'),
  };
  const visible = order.filter((id) => enabled[id]);

  const save = (next: string[]) => {
    setSetting('app.widgetOrder', next);
    postEvent('setting', 'Widget order');
  };

  return (
    <>
      <span className={mainTitleStyle}>{t('settings.order.title')}</span>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-[30px]">
        <div>
          <span className={titleStyle}>{t('welcome.buttons.preview')}</span>
          <div className="mt-4 flex aspect-2/1 w-full items-center justify-center rounded-[12px] bg-modal-secondary shadow-[0_0_0_1px_var(--glass-ring)]">
            <div className="flex max-w-1/2 flex-col items-center">
              {visible.map((id) => (
                <div key={id} className="flex flex-col items-center">
                  <WidgetPreview id={id} />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div>
          <span className={titleStyle}>{t('settings.order.title')}</span>
          <Sortable items={order} getId={(id) => id} onChange={save}>
            <ul>
              {visible.map((id) => (
                <Item key={id} id={id} />
              ))}
            </ul>
          </Sortable>
        </div>
      </div>
    </>
  );
}

export default Overview;
