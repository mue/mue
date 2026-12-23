import {
  Children,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  createElement,
  useEffectEvent,
} from 'react';
import { cn } from 'cn';
import { SearchInput } from '@/components/settings/controls/search-input';
import { Hint } from '@/components/ui/hint';
import { postEvent } from '@/features/stats/api/stats';
import { useT, type TranslationKey } from '@/lib/i18n';
import { useStore } from 'zustand';
import { useSetting } from '@/lib/settings';
import { appState, getAppState, setAppState } from '@/lib/app-state';
import { hideReminder, uiStore } from '@/lib/ui';
import { ErrorBoundary } from 'react-error-boundary';
import { TabError } from '@/features/main-modal/components/tab-error';
import { ReminderInfo } from '@/features/main-modal/components/reminder-info';
import { SidebarToggle } from '@/features/main-modal/components/sidebar-toggle';
import { SIDEBAR_ITEMS, TAB_TYPES } from '@/features/main-modal/tab-config';

type PanelProps = { label: string; name: string; children?: ReactNode };
type Panel = ReactElement<PanelProps>;

export function TabPanel({ children }: PanelProps) {
  return <>{children}</>;
}
type Section = { name: string; label: TranslationKey };
type Trigger = { type: string; data: unknown; id: number } | null;
type DeepLink = { section?: string | null; category?: string | null } | null | undefined;

type Props = {
  children: ReactNode;
  currentTab: string;
  onSectionChange?: (label: string, name: string, chosen?: boolean) => void;
  resetToFirst?: boolean;
  deepLinkData?: DeepLink;
  navigationTrigger?: Trigger;
  sections?: Section[];
  persistent?: boolean;
};

const divider =
  'mx-3 my-2 h-px border-0 bg-modal-active opacity-50 transition-opacity duration-300 in-data-collapsed:mx-2 in-data-collapsed:my-1 in-data-collapsed:opacity-0';

function TabButton({
  name,
  label,
  active,
  collapsed,
  onClick,
}: {
  name: string;
  label: string;
  active: boolean;
  collapsed: boolean;
  onClick: () => void;
}) {
  const { icon: Icon, divided } = SIDEBAR_ITEMS[name] ?? {};

  const experimental = useSetting('experimental.enabled');
  if (name === 'experimental' && !experimental) {
    return <hr className={divider} />;
  }

  const button = (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group/tab relative mx-1 my-[0.15rem] flex w-[calc(100%-0.5rem)] cursor-pointer items-center gap-3 rounded-[10px] border-0 bg-transparent px-3 py-[0.65rem] text-start font-[inherit] text-[16px] font-medium text-glass-foreground outline-none transition-[background,transform] duration-200 last:mb-4 hover:bg-modal-active focus-visible:bg-modal-active focus-visible:shadow-[0_0_0_2px_var(--glass-foreground)] active:scale-[0.98] active:bg-modal-active',
        collapsed && 'justify-center gap-0 p-[0.65rem]',
        active && 'before:absolute before:bg-glass-foreground before:content-[""]',
        active &&
          (collapsed
            ? 'before:start-1/2 before:bottom-0 before:h-[3px] before:w-[60%] before:-translate-x-1/2 before:rounded-t-[2px]'
            : 'before:start-0 before:top-1/2 before:h-[60%] before:w-[3px] before:-translate-y-1/2 before:rounded-e-[2px]'),
      )}
    >
      {Icon &&
        createElement(Icon, {
          className: cn(
            'w-5 shrink-0 text-[20px] transition-colors duration-200 group-hover/tab:text-glass-foreground',
            active ? 'text-glass-foreground' : 'text-glass-muted',
          ),
        })}
      {!collapsed && (
        <>
          {' '}
          <span className="max-w-[200px] overflow-hidden whitespace-nowrap">{label}</span>
        </>
      )}
    </button>
  );

  return (
    <>
      {collapsed ? (
        <Hint label={label} side="right">
          {button}
        </Hint>
      ) : (
        button
      )}
      {!collapsed && divided && <hr className={divider} />}
    </>
  );
}

export function Tabs({
  children,
  currentTab: activeTab,
  onSectionChange,
  resetToFirst,
  deepLinkData,
  navigationTrigger,
  sections,
  persistent,
}: Props) {
  const t = useT();
  const panels = Children.toArray(children).filter(isValidElement) as Panel[];
  const first = panels[0]?.props;

  const sectionByName = (name?: string | null) =>
    name ? sections?.find((section) => section.name === name) : undefined;

  const linkTarget = sectionByName(deepLinkData?.section) ?? sectionByName(deepLinkData?.category);
  const [chosenName, setChosenName] = useState(() => {
    const linked = sectionByName(deepLinkData?.section) ?? sectionByName(deepLinkData?.category);
    return linked?.name ?? first?.name;
  });
  const currentName = linkTarget?.name ?? chosenName;

  const [seenTrigger, setSeenTrigger] = useState(navigationTrigger);
  if (navigationTrigger !== seenTrigger) {
    setSeenTrigger(navigationTrigger);
    const target =
      navigationTrigger?.type === 'settings-section'
        ? sectionByName(navigationTrigger.data as string)
        : undefined;
    if (target) setChosenName(target.name);
  }

  const [seenReset, setSeenReset] = useState(resetToFirst);
  if (resetToFirst !== seenReset) {
    setSeenReset(resetToFirst);
    if (resetToFirst && first) setChosenName(first.name);
  }
  const reminder = useStore(uiStore, (state) => state.reminder);
  const collapsed = useStore(appState, (state) => state.sidebarCollapsed);
  const [query, setQuery] = useState('');
  const content = useRef<HTMLDivElement>(null);

  const linkedSection = sectionByName(currentName);
  const currentLabel = linkedSection
    ? t(linkedSection.label)
    : (panels.find((panel) => panel.props.name === currentName)?.props.label ?? first?.label);

  const select = (label: string, name: string) => {
    if (name !== currentName) postEvent('tab', `Opened ${name}`);
    setChosenName(name);
    onSectionChange?.(label, name, true);
  };

  const announceInitial = useEffectEvent(() => {
    if (currentLabel && currentName) onSectionChange?.(currentLabel, currentName);
  });

  const announceLink = useEffectEvent(() => {
    if (linkTarget) onSectionChange?.(t(linkTarget.label), linkTarget.name);
  });

  const announceFirst = useEffectEvent(() => {
    if (resetToFirst && first) onSectionChange?.(first.label, first.name);
  });

  useEffect(() => announceInitial(), []);
  useEffect(() => announceLink(), [linkTarget?.name]);
  useLayoutEffect(() => announceFirst(), [resetToFirst]);
  useLayoutEffect(() => {
    if (content.current) content.current.scrollTop = 0;
  }, [currentName]);

  const sidebar = activeTab === TAB_TYPES.SETTINGS || activeTab === TAB_TYPES.DISCOVER;
  const toggleSidebar = () => setAppState({ sidebarCollapsed: !getAppState().sidebarCollapsed });

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'b') {
        event.preventDefault();
        if (sidebar) toggleSidebar();
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [sidebar]);

  const visible = panels.filter(
    (panel) => !query.trim() || panel.props.label.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="flex size-full overflow-hidden">
      {sidebar && (
        <div
          data-collapsed={collapsed || undefined}
          className={cn(
            'modalSidebar relative m-0 h-full shrink-0 overflow-x-hidden overflow-y-auto rounded-s-[12px] rounded-e-none bg-modal transition-[min-width] duration-400 ease-[cubic-bezier(0.4,0,0.2,1)]',
            collapsed ? 'min-w-16 px-1 py-3' : 'min-w-[250px] px-2 py-3',
          )}
        >
          <div
            className={cn(
              'mb-2 flex flex-row-reverse items-center gap-2',
              collapsed ? 'justify-center' : 'justify-between',
            )}
          >
            <SidebarToggle collapsed={collapsed} onToggle={toggleSidebar} />
            {!collapsed && activeTab === TAB_TYPES.SETTINGS && (
              <SearchInput
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('search.widget.label')}
                compact
              />
            )}
          </div>
          {visible.map((panel) => (
            <TabButton
              key={panel.props.name}
              name={panel.props.name}
              label={panel.props.label}
              active={panel.props.label === currentLabel}
              collapsed={collapsed}
              onClick={() => select(panel.props.label, panel.props.name)}
            />
          ))}
          {query.trim() && visible.length === 0 && (
            <div className="px-4 py-8 text-center text-[14px] text-glass-foreground opacity-60">
              {t('weather.widget.not_found')}
            </div>
          )}
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <ReminderInfo visible={reminder} onHide={hideReminder} />
        <div
          className="modalTabContent mb-0 flex min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto rounded-[12px] bg-background px-8 pt-4 pb-8 [&_hr]:w-full [&_hr]:bg-[rgb(196_196_196/74%)] [&_hr]:outline-none"
          ref={content}
        >
          {panels.map((panel, index) =>
            panel.props.label === currentLabel ? (
              <ErrorBoundary
                key={persistent ? 'panel' : `error-boundary-${index}`}
                FallbackComponent={TabError}
              >
                {panel.props.children}
              </ErrorBoundary>
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
}
