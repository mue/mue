import { cn } from 'cn';
import {
  Children,
  Fragment,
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
import { ErrorBoundary } from 'react-error-boundary';
import { useStore } from 'zustand';

import { SearchInput } from '@/components/settings/controls/search-input';
import { Hint } from '@/components/ui/hint';
import { appState, getAppState, setAppState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { hideReminder, uiStore } from '@/lib/ui';

import { ReminderInfo } from '@/features/main-modal/components/reminder-info';
import { SidebarToggle } from '@/features/main-modal/components/sidebar-toggle';
import { TabError } from '@/features/main-modal/components/tab-error';
import { SIDEBAR_ITEMS, TAB_TYPES } from '@/features/main-modal/tab-config';
import { postEvent } from '@/features/stats/api/stats';

type PanelProps = { label: string; name: string; keywords?: string; children?: ReactNode };
type Panel = ReactElement<PanelProps>;

export function TabPanel({ children }: PanelProps) {
  return <>{children}</>;
}

type DeepLink = { section?: string | null; category?: string | null } | null | undefined;

type Props = {
  children: ReactNode;
  currentTab: string;
  onSectionChange?: (label: string, name: string, chosen?: boolean) => void;
  deepLinkData?: DeepLink;
  persistent?: boolean;
};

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
  const Icon = SIDEBAR_ITEMS[name]?.icon;

  const button = (
    <button
      type="button"
      onClick={onClick}
      aria-label={collapsed ? label : undefined}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'box-border flex h-9 w-full shrink-0 cursor-pointer items-center gap-3 rounded-[8px] border-0 px-2.5 text-start text-[14px] font-medium transition-colors duration-150 [font-family:inherit] focus-visible:ring-2 focus-visible:ring-ring',
        collapsed && 'justify-center px-0',
        active
          ? 'bg-secondary text-foreground'
          : 'bg-transparent text-muted-foreground hover:text-foreground',
      )}
    >
      {Icon &&
        createElement(Icon, {
          className: cn('shrink-0 text-[17px]', active && 'text-brand-ink'),
        })}

      {!collapsed && <span className="truncate">{label}</span>}
    </button>
  );

  return collapsed ? (
    <Hint label={label} side="right">
      {button}
    </Hint>
  ) : (
    button
  );
}

export function Tabs({
  children,
  currentTab: activeTab,
  onSectionChange,
  deepLinkData,
  persistent,
}: Props) {
  const t = useT();

  const panels = Children.toArray(children).filter(isValidElement) as Panel[];
  const first = panels[0]?.props;

  const panelByName = (name?: string | null) => {
    return name ? panels.find((panel) => panel.props.name === name)?.props : undefined;
  };

  const linkTarget = panelByName(deepLinkData?.section) ?? panelByName(deepLinkData?.category);

  const [chosenName, setChosenName] = useState(() => {
    const linked = panelByName(deepLinkData?.section) ?? panelByName(deepLinkData?.category);

    return linked?.name ?? first?.name;
  });

  const currentName = linkTarget?.name ?? chosenName;

  const reminder = useStore(uiStore, (state) => state.reminder);
  const collapsed = useStore(appState, (state) => state.sidebarCollapsed);

  const experimental = useSetting('experimental.enabled');
  const [query, setQuery] = useState('');
  const content = useRef<HTMLDivElement>(null);

  const currentLabel = panelByName(currentName)?.label ?? first?.label;

  const select = (label: string, name: string) => {
    if (name !== currentName) {
      postEvent('tab', `Opened ${name}`);
    }

    setChosenName(name);
    onSectionChange?.(label, name, true);
  };

  const announceInitial = useEffectEvent(() => {
    if (currentLabel && currentName) {
      onSectionChange?.(currentLabel, currentName);
    }
  });

  const announceLink = useEffectEvent(() => {
    if (linkTarget) {
      onSectionChange?.(linkTarget.label, linkTarget.name);
    }
  });

  useEffect(() => announceInitial(), []);
  useEffect(() => announceLink(), [linkTarget?.name]);

  useLayoutEffect(() => {
    if (content.current) {
      content.current.scrollTop = 0;
    }
  }, [currentName]);

  const sidebar = activeTab === TAB_TYPES.SETTINGS || activeTab === TAB_TYPES.DISCOVER;
  const toggleSidebar = () => setAppState({ sidebarCollapsed: !getAppState().sidebarCollapsed });

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'b') {
        event.preventDefault();

        if (sidebar) {
          toggleSidebar();
        }
      }
    };

    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [sidebar]);

  const activePanel = panels.find((panel) => panel.props.label === currentLabel);
  const visible = panels.filter(
    ({ props: { label, name, keywords = '' } }) =>
      (name !== 'experimental' || experimental) &&
      `${label} ${keywords}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const groupOf = (panel?: Panel) => panel && SIDEBAR_ITEMS[panel.props.name]?.group;

  return (
    <div className="flex size-full overflow-hidden">
      {sidebar && (
        <nav
          className={cn(
            'modalSidebar box-border flex h-full shrink-0 flex-col gap-0.5 overflow-x-hidden overflow-y-auto border-0 border-e border-solid border-border p-3 transition-[width] duration-300 ease-out-expo',
            collapsed ? 'w-16' : 'w-[230px]',
          )}
        >
          <div
            className={cn(
              'mb-2 flex items-center gap-1',
              collapsed ? 'justify-center' : 'justify-end',
            )}
          >
            {!collapsed && activeTab === TAB_TYPES.SETTINGS && (
              <SearchInput
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('settings.search.placeholder')}
              />
            )}

            <SidebarToggle collapsed={collapsed} onToggle={toggleSidebar} />
          </div>

          {visible.map((panel, index) => {
            const { name, label } = panel.props;
            const group = groupOf(panel);
            const starts = group && group !== groupOf(visible[index - 1]);

            return (
              <Fragment key={name}>
                {starts &&
                  (collapsed ? (
                    index > 0 && <hr className="my-1.5 h-px w-full shrink-0 border-0 bg-border" />
                  ) : (
                    <span className="px-2.5 pt-3 pb-1 text-[12px] font-medium text-muted-foreground">
                      {t(group)}
                    </span>
                  ))}

                <TabButton
                  name={name}
                  label={label}
                  active={label === currentLabel}
                  collapsed={collapsed}
                  onClick={() => select(label, name)}
                />
              </Fragment>
            );
          })}

          {visible.length === 0 && (
            <div className="px-2.5 py-6 text-center text-[13px] text-muted-foreground">
              {t('settings.search.empty')}
            </div>
          )}
        </nav>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <ReminderInfo visible={reminder} onHide={hideReminder} />

        <div
          className="modalTabContent box-border flex min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto px-8 pt-6 pb-8 [scrollbar-gutter:stable]"
          ref={content}
        >
          {activePanel && (
            <ErrorBoundary
              key={persistent ? 'panel' : activePanel.props.name}
              FallbackComponent={TabError}
            >
              {activePanel.props.children}
            </ErrorBoundary>
          )}
        </div>
      </div>
    </div>
  );
}
