import { cn } from 'cn';
import { ArrowLeftIcon, ArrowRightIcon, ChevronRightIcon, XIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import mueAboutIcon from '@/assets/icons/mue_about.png';
import { closeButton } from '@/components/classes';
import { Hint } from '@/components/ui/hint';
import { useT, translationExists, type TranslationKey } from '@/lib/i18n';

import { WINDOW_TABS, TAB_TYPES, settingsSectionKey } from '@/features/main-modal/tab-config';
import { useLibrary } from '@/features/marketplace/library';
import type { Breadcrumb } from '@/features/marketplace/views/discover';
import { findWidget } from '@/features/widgets/api/items';
import { useWidgetNames } from '@/features/widgets/widget-types';

type Crumb = { label: string; onClick?: () => void };

type Props = {
  currentTab: string;
  currentSection: string;
  currentSectionName: string;
  currentSubSection: string | null;
  iframeBreadcrumbs: Breadcrumb[];
  onTabChange: (tab: string) => void;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  onClose: () => void;
  onBack: () => void;
  onForward: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
};

const titleKeys: Record<string, string> = { customcss: 'custom_css', sync: 'bookmark_sync' };

export function ModalTopBar({
  currentTab,
  currentSection,
  currentSectionName,
  currentSubSection,
  iframeBreadcrumbs,
  onTabChange,
  onSubSectionChange,
  onClose,
  onBack,
  onForward,
  canGoBack,
  canGoForward,
}: Props) {
  const t = useT();
  const widgetName = useWidgetNames();
  const installed = useLibrary((library) => library.installed.length);

  const subSectionLabel = (subSection: string, sectionName: string) => {
    const key = `${settingsSectionKey(sectionName)}.${titleKeys[subSection] ?? subSection}.title`;

    return translationExists(key)
      ? t(key as TranslationKey)
      : subSection.charAt(0).toUpperCase() + subSection.slice(1);
  };

  const tabButton = WINDOW_TABS.find(({ tab }) => tab === currentTab);
  const crumbs: Crumb[] = [];

  if (tabButton) {
    const nested = iframeBreadcrumbs.length > 0;

    crumbs.push({
      label: t(tabButton.messageKey),
      onClick: nested ? () => navigate('/discover/all') : undefined,
    });

    if (nested) {
      for (const { label, route } of iframeBreadcrumbs.slice(1)) {
        crumbs.push({ label, onClick: route ? () => navigate(route) : undefined });
      }
    } else if (currentSection) {
      crumbs.push({
        label: currentSection,
        onClick: currentSubSection ? () => onSubSectionChange(null, currentSectionName) : undefined,
      });

      if (currentSubSection && currentSectionName === 'widgets') {
        const [id = '', page] = currentSubSection.split('/');
        const type = findWidget(id)?.type;

        crumbs.push({
          label: widgetName(id),
          onClick: page ? () => onSubSectionChange(id, currentSectionName) : undefined,
        });

        if (page && type) {
          crumbs.push({ label: subSectionLabel(page, type) });
        }
      } else if (currentSubSection) {
        crumbs.push({ label: subSectionLabel(currentSubSection, currentSectionName) });
      }
    }
  }

  return (
    <div className="modalTopBar relative z-100 box-border flex h-14 shrink-0 items-center gap-4 border-0 border-b border-solid border-border ps-4 pe-3">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex shrink-0">
          {(
            [
              [
                t('common.navigation.back'),
                t('common.navigation.navigate_back'),
                onBack,
                !canGoBack,
                ArrowLeftIcon,
              ],
              [
                t('common.navigation.forward'),
                t('common.navigation.navigate_forward'),
                onForward,
                !canGoForward,
                ArrowRightIcon,
              ],
            ] as const
          ).map(([hint, label, onClick, disabled, Icon]) => (
            <Hint key={hint} label={hint}>
              <button
                type="button"
                onClick={onClick}
                disabled={disabled}
                aria-label={label}
                className={cn(
                  closeButton,
                  'disabled:pointer-events-none disabled:opacity-30 rtl:-scale-x-100',
                )}
              >
                <Icon />
              </button>
            </Hint>
          ))}
        </div>

        <img src={mueAboutIcon} alt="Mue" className="size-7 shrink-0" draggable={false} />

        {crumbs.length > 0 && (
          <nav
            className="flex min-w-0 items-center text-[14px]"
            aria-label={t('common.navigation.breadcrumb_navigation')}
          >
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;

              return (
                <span key={index} className={cn('flex min-w-0 items-center', !last && 'shrink-0')}>
                  {crumb.onClick ? (
                    <button
                      type="button"
                      onClick={crumb.onClick}
                      aria-label={t('common.navigation.navigate_to', { item: crumb.label })}
                      className="cursor-pointer rounded-[4px] border-0 bg-transparent p-0 text-[14px] whitespace-nowrap text-muted-foreground transition-colors duration-150 [font-family:inherit] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {crumb.label}
                    </button>
                  ) : (
                    <span
                      aria-current={last ? 'page' : undefined}
                      className={cn(
                        'truncate',
                        last ? 'font-semibold text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      {crumb.label}
                    </span>
                  )}

                  {!last && (
                    <ChevronRightIcon
                      aria-hidden="true"
                      className="mx-1.5 shrink-0 text-[14px] text-muted-foreground rtl:rotate-180"
                    />
                  )}
                </span>
              );
            })}
          </nav>
        )}
      </div>

      <div className="flex h-full shrink-0 items-center gap-2">
        <div className="flex h-full">
          {WINDOW_TABS.map(({ tab, messageKey }) => {
            const active = currentTab === tab;

            return (
              <button
                key={tab}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onTabChange(tab)}
                className={cn(
                  'relative flex h-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3 text-[14px] font-medium transition-colors duration-150 [font-family:inherit] after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand after:transition-transform after:duration-300 after:ease-out-expo after:content-[""] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                  active
                    ? 'text-foreground after:scale-x-100'
                    : 'text-muted-foreground after:scale-x-0 hover:text-foreground',
                )}
              >
                {t(messageKey)}

                {tab === TAB_TYPES.LIBRARY && installed > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-secondary px-1.5 box-border text-[12px] font-semibold tabular-nums">
                    {installed}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <Hint label={t('welcome.buttons.close')}>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('welcome.buttons.close')}
            className={closeButton}
          >
            <XIcon />
          </button>
        </Hint>
      </div>
    </div>
  );
}
