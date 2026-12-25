import { cn } from 'cn';
import { Suspense, lazy, useEffect, useState } from 'react';
import { useStore } from 'zustand';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { setPlacing, uiStore } from '@/lib/ui';

import { useDeepLink } from '@/app/router';
import { useMaximised } from '@/features/maximise/use-maximised';
import { columnOf, inColumn, useShownWidgets } from '@/features/widgets/api/items';
import { PageMenu } from '@/features/widgets/components/page-menu';
import { usePageLook } from '@/features/widgets/components/use-widget-look';
import { WidgetBoundary } from '@/features/widgets/components/widget-boundary';
import { WidgetFrame } from '@/features/widgets/components/widget-frame';
import { WidgetGroup } from '@/features/widgets/components/widget-group';
import { WIDGETS } from '@/features/widgets/definitions';
import { findSpace } from '@/features/widgets/editor/push';
import { useEditorRoute } from '@/features/widgets/editor/route';
import { widgetUndo } from '@/features/widgets/editor/undo';
import { useKeptApart } from '@/features/widgets/editor/use-kept-apart';
import type { WidgetItem } from '@/features/widgets/settings';
import { VIEWS } from '@/features/widgets/views';

const MoveHandle = lazy(() => import('@/features/widgets/editor/move-handle'));
const Editor = lazy(() => import('@/features/widgets/editor/editor'));

const SMALL_SCREEN = 640;
const INTRODUCED_AFTER = 2200;
const SETTLE_DELAY = 600;

const SIDES = {
  left: 'left-4 items-start text-left',
  right: 'right-4 items-end text-right',
} as const;

const SIDE_NAMES = ['left', 'right'] as const;

export function Widgets() {
  const t = useT();
  const shown = useShownWidgets();
  const { open: editing, selected } = useEditorRoute();
  const behindSettings = useDeepLink() !== null;
  const offline = useSetting('app.offlineMode');
  const beneath = useSetting('quoteInfo.beneath');
  const pageLook = usePageLook();
  const covered = useStore(uiStore, (state) => state.dialogs > 0);

  const maximisedBy = useStore(uiStore, (state) => state.maximisedBy);

  const maximised = useMaximised(
    editing,
    shown.some(({ id, type }) => type === 'maximise' && (maximisedBy ?? id) === id),
  );

  const placing = useStore(uiStore, (state) => state.placing);

  const { stacked, arranged } = useKeptApart(!editing && !maximised);

  const [fadeIn, setFadeIn] = useState(false);

  useEffect(() => {
    if (!fadeIn) {
      return;
    }

    const timer = setTimeout(() => setFadeIn(false), INTRODUCED_AFTER);

    return () => clearTimeout(timer);
  }, [fadeIn]);

  useEffect(() => widgetUndo.watch(), []);

  useEffect(() => {
    return uiStore.subscribe(({ welcome }, previous) => {
      if (welcome === previous.welcome) {
        return;
      }

      if (welcome === 'done') {
        setFadeIn(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!placing) {
      return;
    }

    const timer = setTimeout(() => {
      setPlacing(null);

      if (window.innerWidth >= SMALL_SCREEN) {
        findSpace(placing, true);
      }
    }, SETTLE_DELAY);

    return () => clearTimeout(timer);
  }, [placing]);

  const selectedType = shown.find(({ id }) => id === selected)?.type;

  useEffect(() => {
    if (selectedType) {
      void VIEWS[selectedType].quick.preload();
    }
  }, [selectedType]);

  const rowsOf = (group: WidgetItem, members: WidgetItem[]) => {
    const inRow = group.settings?.direction === 'row';
    const onSide = !group.position && columnOf(group) !== 'center';

    if (!inRow && !onSide) {
      return members.map(renderWidget);
    }

    const isBeneath = (quote: WidgetItem | undefined, info: WidgetItem | undefined) => {
      const keep = (info?.settings?.beneath as boolean | undefined) ?? beneath;

      return quote?.type === 'quote' && info?.type === 'quoteInfo' && (keep || !inRow);
    };

    return members.map((member, index) => {
      const next = members[index + 1];

      if (isBeneath(members[index - 1], member)) {
        return null;
      }

      return isBeneath(member, next) ? (
        <div
          key={member.id}
          className="flex flex-col items-center gap-5 in-data-[column=left]:items-start in-data-[column=right]:items-end"
        >
          {renderWidget(member)}
          {next && renderWidget(next)}
        </div>
      ) : (
        renderWidget(member)
      );
    });
  };

  const inGroup = ({ position, column }: WidgetItem) => {
    return !position && shown.some(({ id, type }) => type === 'group' && id === column);
  };

  function renderWidget(item: WidgetItem) {
    if (item.type === 'group') {
      const members = inColumn(shown, item.id);

      return (
        <WidgetBoundary key={item.id} item={item} quiet>
          <WidgetFrame item={item} editing={editing} stacked={stacked !== null && !inGroup(item)}>
            {(members.length > 0 || editing) && (
              <WidgetGroup position={item.position} empty={members.length === 0}>
                {rowsOf(item, members)}
              </WidgetGroup>
            )}
          </WidgetFrame>
        </WidgetBoundary>
      );
    }

    const { component: Component } = VIEWS[item.type];

    return (
      <WidgetBoundary key={item.id} item={item} quiet>
        <WidgetFrame item={item} editing={editing} stacked={stacked !== null && !inGroup(item)}>
          <Suspense fallback={null}>
            {Component && !(WIDGETS[item.type].needsInternet && offline) && <Component />}
          </Suspense>
        </WidgetFrame>
      </WidgetBoundary>
    );
  }

  const sides = SIDE_NAMES.map((side) => ({ side, items: inColumn(shown, side) }));
  const groups = shown.filter(({ type }) => type === 'group');

  const placedInside = new Set([
    ...sides.flatMap(({ items }) => items),
    ...groups.flatMap(({ id }) => inColumn(shown, id)),
  ]);

  return (
    <>
      <PageMenu />

      <main
        id="widgets"
        style={{ ...pageLook, ...(stacked && { top: stacked.top, bottom: stacked.bottom }) }}
        inert={editing}
        aria-hidden={behindSettings || undefined}
        className={cn(
          'pointer-events-none',
          maximised && 'invisible **:transition-none!',
          fadeIn && 'fade-in-widgets',
          stacked &&
            'absolute inset-x-0 justify-start! gap-3! overflow-x-hidden overflow-y-auto overscroll-contain px-4 pt-0! [scrollbar-width:none] before:order-first before:mt-auto before:-mb-3 before:content-[""] after:order-last after:-mt-3 after:mb-auto after:content-[""]',
        )}
      >
        {shown.filter((item) => !placedInside.has(item)).map(renderWidget)}

        {sides.map(
          ({ side, items }) =>
            items.length > 0 && (
              <div
                key={side}
                data-column={side}
                className={cn(
                  stacked && 'contents!',
                  'pointer-events-none absolute inset-y-0 flex max-w-1/3 flex-col [--group-room:33.33vw] justify-center gap-5',
                  SIDES[side],
                )}
              >
                {items.map(renderWidget)}
              </div>
            ),
        )}

        <h1 className="sr-only">{t('app.tab_name')}</h1>
      </main>

      <Suspense fallback={null}>
        {editing ? (
          <Editor selected={selected} />
        ) : (
          !maximised && !covered && !arranged && <MoveHandle />
        )}
      </Suspense>
    </>
  );
}
