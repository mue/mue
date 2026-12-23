import { cn } from 'cn';
import { ArrowLeftIcon, ArrowRightIcon, ChevronRightIcon, XIcon } from 'lucide-react';
import { navigate } from 'wouter/use-hash-location';

import mueAboutIcon from '@/assets/icons/mue_about.png';
import { Button } from '@/components/ui/button';
import { Hint } from '@/components/ui/hint';
import { useT, translationExists, type TranslationKey } from '@/lib/i18n';

import { NAVBAR_BUTTONS, TAB_TYPES, settingsSectionKey } from '@/features/main-modal/tab-config';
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

const iconButton =
  'grid shrink-0 cursor-pointer place-items-center border-0 bg-transparent font-[inherit] text-glass-foreground transition-all hover:bg-modal-active';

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
    const key = `${settingsSectionKey(sectionName)}.${subSection}.title`;

    return translationExists(key)
      ? t(key as TranslationKey)
      : subSection.charAt(0).toUpperCase() + subSection.slice(1);
  };

  const tabButton = NAVBAR_BUTTONS.find(({ tab }) => tab === currentTab);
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
    <div className="modalTopBar relative z-100 flex shrink-0 items-center justify-between border-0 border-b border-solid border-modal-active bg-background p-6 backdrop-blur-[16px] backdrop-saturate-180">
      <div className="flex shrink-0 items-center gap-4">
        <div className="flex gap-1">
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
                  iconButton,
                  'rounded-[8px] p-2 duration-300 disabled:cursor-not-allowed disabled:bg-transparent disabled:opacity-30',
                )}
              >
                <Icon className="text-[1.2rem]" />
              </button>
            </Hint>
          ))}
        </div>

        <img src={mueAboutIcon} alt="Mue" className="h-8 w-auto" draggable={false} />

        {crumbs.length > 0 && (
          <nav
            className="flex items-center text-[0.95rem] font-medium"
            aria-label={t('common.navigation.breadcrumb_navigation')}
          >
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;

              return (
                <span key={index} className="flex items-center">
                  {crumb.onClick ? (
                    <button
                      type="button"
                      onClick={crumb.onClick}
                      aria-label={t('common.navigation.navigate_to', { item: crumb.label })}
                      className="cursor-pointer border-0 bg-transparent p-0 font-[inherit] text-[length:inherit] font-[number:inherit] whitespace-nowrap text-glass-muted transition-opacity duration-200 hover:underline hover:opacity-70"
                    >
                      {crumb.label}
                    </button>
                  ) : (
                    <span
                      aria-current={last ? 'page' : undefined}
                      className={cn(
                        'whitespace-nowrap transition-opacity duration-200',
                        last ? 'font-semibold text-glass-foreground' : 'text-glass-muted',
                      )}
                    >
                      {crumb.label}
                    </span>
                  )}

                  {!last && (
                    <ChevronRightIcon
                      aria-hidden="true"
                      className="mx-1 text-[1.2rem] text-glass-muted opacity-50"
                    />
                  )}
                </span>
              );
            })}
          </nav>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="flex flex-row gap-2">
          {NAVBAR_BUTTONS.map(({ tab, icon: Icon, messageKey }) => (
            <Button
              key={tab}
              type="navigation"
              onClick={() => onTabChange(tab)}
              active={currentTab === tab}
              icon={<Icon />}
              label={t(messageKey)}
              badge={tab === TAB_TYPES.LIBRARY && installed > 0 ? installed : undefined}
            />
          ))}
        </div>

        <Hint label={t('welcome.buttons.close')}>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('welcome.buttons.close')}
            className={cn(iconButton, 'rounded-[12px] p-[0.4rem] duration-500')}
          >
            <XIcon className="text-[24px]" />
          </button>
        </Hint>
      </div>
    </div>
  );
}
