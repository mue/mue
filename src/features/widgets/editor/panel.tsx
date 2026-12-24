import { ChevronRightIcon } from 'lucide-react';
import { Suspense, useState } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { Slider } from '@/components/settings/controls/slider';
import { Group } from '@/components/settings/group';
import { PageRow } from '@/components/settings/page-row';
import { Row } from '@/components/settings/row';
import { FontAndColour, type StyledWidget } from '@/components/settings/widget-appearance';
import { useT } from '@/lib/i18n';
import { useSetting, WidgetScope, type PathOf } from '@/lib/settings';
import { setSetupDialog } from '@/lib/ui';

import { SettingsLoader } from '@/features/settings/settings-loader';
import { isButton, WIDGETS } from '@/features/widgets/definitions';
import { LayoutSection } from '@/features/widgets/editor/layout-section';
import { PanelFrame, type PanelProps } from '@/features/widgets/editor/panel-frame';
import { PanelMenu } from '@/features/widgets/editor/panel-menu';
import { QuickLoader } from '@/features/widgets/editor/quick-loader';
import { usePlacement } from '@/features/widgets/editor/use-placement';
import { useWidgetActions } from '@/features/widgets/hooks';
import { WidgetOptions } from '@/features/widgets/options/widget-options';
import type { WidgetItem, WidgetType } from '@/features/widgets/settings';
import { VIEWS } from '@/features/widgets/views';
import { useWidgetNames } from '@/features/widgets/widget-types';

type Props = PanelProps & { item: WidgetItem; onSelect: (id: string) => void };
type OpenPage = (page: string) => void;

const isStyled = (type: WidgetType): type is StyledWidget => 'font' in WIDGETS[type].defaults;

function FontPageRow({ widget, onOpen }: { widget: StyledWidget; onOpen: OpenPage }) {
  const t = useT();
  const family = useSetting(`${widget}.font.family`);

  return (
    <PageRow
      title={t('widgets.editor.font')}
      value={family || t('common.actions.default')}
      onClick={() => onOpen('font')}
    />
  );
}

function MainPage({ item, onOpen }: { item: WidgetItem; onOpen: OpenPage }) {
  const t = useT();
  const placement = usePlacement(item);
  const { type } = item;

  const Quick = VIEWS[type].quick;
  const size = t('widgets.editor.size');
  const zoom = `${type}.zoom` as PathOf<number>;

  return (
    <>
      <Group>
        <Suspense fallback={<QuickLoader />}>
          <Quick
            currentSubSection={null}
            onSubSectionChange={(page) => page && onOpen(page)}
            sectionName={type}
          />
        </Suspense>

        {'zoom' in WIDGETS[type].defaults && (
          <Row title={size} reset={zoom}>
            <Slider name={zoom} title={size} min={10} max={400} unit="%" />
          </Row>
        )}
      </Group>

      <Group>
        {isStyled(type) && <FontPageRow widget={type} onOpen={onOpen} />}

        <PageRow
          title={t('widgets.editor.position')}
          value={placement}
          onClick={() => onOpen('position')}
        />
      </Group>
    </>
  );
}

export function EditorPanel({ item, onSelect, ...panel }: Props) {
  const t = useT();
  const nameOf = useWidgetNames();
  const { duplicate, remove } = useWidgetActions();

  const [page, setPage] = useState<string | null>(null);

  const { id, type } = item;
  const name = nameOf(id);
  const button = isButton(type);

  const titles: Record<string, string> = {
    font: t('widgets.editor.font'),
    position: t('widgets.editor.position'),
  };

  const copyWidget = () => {
    const copy = duplicate(id);

    if (copy) {
      onSelect(copy);
    }
  };

  const content = () => {
    if (!page) {
      return <MainPage item={item} onOpen={setPage} />;
    }

    if (page === 'position') {
      return <LayoutSection item={item} />;
    }

    if (page === 'font' && isStyled(type)) {
      return <FontAndColour widget={type} />;
    }

    return (
      <Suspense fallback={<SettingsLoader />}>
        <WidgetOptions
          item={item}
          subSection={page}
          onSubSectionChange={(next) => setPage(next || null)}
        />
      </Suspense>
    );
  };

  return (
    <WidgetScope value={id}>
      <PanelFrame
        {...panel}
        title={page ? (titles[page] ?? '') : name}
        page={page}
        onBack={page ? () => setPage(null) : undefined}
        menu={
          !page && (
            <PanelMenu
              onDuplicate={copyWidget}
              onShare={button ? undefined : () => setSetupDialog({ kind: 'share', widget: id })}
              onDelete={() => remove(id)}
            />
          )
        }
        footer={
          !page &&
          !button && (
            <button
              type="button"
              onClick={() => navigate(`/settings/widgets/${id}`)}
              className="flex h-10 w-full shrink-0 cursor-pointer items-center justify-between gap-2 border-0 border-t border-solid border-border bg-transparent px-4 text-[13px] font-medium text-muted-foreground transition-colors duration-150 [font-family:inherit] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <span className="truncate">{t('widgets.editor.all_settings', { name })}</span>
              <ChevronRightIcon className="shrink-0 text-[16px] rtl:rotate-180" />
            </button>
          )
        }
      >
        {content()}
      </PanelFrame>
    </WidgetScope>
  );
}
