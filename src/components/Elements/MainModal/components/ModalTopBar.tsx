import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { MdArrowBack, MdArrowForward, MdChevronRight, MdClose } from 'react-icons/md';
import { cn } from 'cn';
import mueAboutIcon from 'assets/icons/mue_about.png';
import { Button as LegacyButton } from 'components/Elements';
import { Hint } from 'components/Hint';
import { useT } from 'contexts';
import { NAVBAR_BUTTONS, TAB_TYPES } from '../constants/tabConfig';

const Button = LegacyButton as ComponentType<{
  type: string;
  onClick: () => void;
  active: boolean;
  icon: ReactNode;
  label: string;
  badge?: number;
}>;

const marketplaceKeys: Record<string, string> = {
  photo_packs: 'modals.main.marketplace.photo_packs',
  'photo packs': 'modals.main.marketplace.photo_packs',
  photos: 'modals.main.marketplace.photo_packs',
  quote_packs: 'modals.main.marketplace.quote_packs',
  'quote packs': 'modals.main.marketplace.quote_packs',
  quotes: 'modals.main.marketplace.quote_packs',
  preset_settings: 'modals.main.marketplace.preset_settings',
  'preset settings': 'modals.main.marketplace.preset_settings',
  settings: 'modals.main.marketplace.preset_settings',
  collections: 'modals.main.marketplace.collections',
  all: 'modals.main.marketplace.all',
};

const crumbCategories: Record<string, string> = {
  'photo packs': 'photo_packs',
  'quote packs': 'quote_packs',
  'preset settings': 'preset_settings',
  collections: 'collections',
  marketplace: 'all',
};

type Crumb = { label: string; onClick: (() => void) | null };
type IframeCrumb = { label: string; href?: string; clickable?: boolean };
type ProductView = {
  name: string;
  type?: string;
  isCollection?: boolean;
  collectionTitle?: string;
  fromCollection?: boolean;
  onBack?: () => void;
} | null;

type Props = {
  currentTab: string;
  currentSection: string;
  currentSectionName: string;
  currentSubSection: string | null;
  productView: ProductView;
  iframeBreadcrumbs: IframeCrumb[];
  onTabChange: (tab: string) => void;
  onSubSectionChange: (subSection: string | null, sectionName: string) => void;
  onClose: () => void;
  onBack: () => void;
  onForward: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
};

const installedCount = () => {
  try {
    return (JSON.parse(localStorage.getItem('installed') ?? '[]') ?? []).length as number;
  } catch {
    return 0;
  }
};

const iconButton =
  'grid shrink-0 cursor-pointer place-items-center border-0 bg-transparent font-[inherit] text-glass-foreground transition-all hover:bg-modal-active';

export function ModalTopBar({
  currentTab,
  currentSection,
  currentSectionName,
  currentSubSection,
  productView,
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
  const navigate = useNavigate();
  const [installed, setInstalled] = useState(installedCount);

  useEffect(() => {
    const update = () => setInstalled(installedCount());
    window.addEventListener('storage', update);
    window.addEventListener('installedAddonsChanged', update);
    return () => {
      window.removeEventListener('storage', update);
      window.removeEventListener('installedAddonsChanged', update);
    };
  }, []);

  const subSectionLabel = (subSection: string, sectionName: string) => {
    const key = `modals.main.settings.sections.${sectionName}.${subSection}.title`;
    const translated = t(key);
    return translated && translated !== key
      ? translated
      : subSection.charAt(0).toUpperCase() + subSection.slice(1);
  };

  const followCrumb = (href: string, category: string | undefined, stepsBack: number) => {
    if (href.includes('type=')) {
      const type = new URLSearchParams(href.split('?')[1]).get('type');
      if (type) navigate(`/discover/${type}`);
    } else if (href.includes('/collections')) {
      navigate('/discover/collections');
    } else if (href.includes('/collection/')) {
      const id = href.split('/collection/')[1]?.split('?')[0];
      if (id) navigate(`/discover/collection/${id}`);
    } else if (category) {
      navigate(`/discover/${category}`);
    } else if (href === '/marketplace' || href === '/marketplace/') {
      navigate('/discover/all');
    } else {
      for (let step = 0; step < stepsBack; step++) window.history.back();
    }
  };

  const tabButton = NAVBAR_BUTTONS.find(({ tab }) => tab === currentTab);
  const crumbs: Crumb[] = [];

  if (tabButton) {
    const nested = iframeBreadcrumbs?.length > 0;
    crumbs.push({
      label: t(tabButton.messageKey),
      onClick: nested || productView ? () => navigate('/discover/all') : null,
    });

    if (nested) {
      const relevant = iframeBreadcrumbs.slice(1);
      relevant.forEach((crumb, index) => {
        const lower = crumb.label.toLowerCase();
        const key = marketplaceKeys[lower];
        const href = crumb.href;
        crumbs.push({
          label: key ? t(key) : crumb.label,
          onClick:
            crumb.clickable && index < relevant.length - 1 && href
              ? () => followCrumb(href, crumbCategories[lower], relevant.length - index - 1)
              : null,
        });
      });
    } else if (productView) {
      if (productView.isCollection) {
        crumbs.push({ label: productView.collectionTitle || productView.name, onClick: null });
      } else {
        if (productView.fromCollection && productView.collectionTitle) {
          crumbs.push({ label: productView.collectionTitle, onClick: productView.onBack ?? null });
        } else {
          const key = productView.type ? marketplaceKeys[productView.type] : undefined;
          if (key) crumbs.push({ label: t(key), onClick: productView.onBack ?? null });
        }
        crumbs.push({ label: productView.name, onClick: null });
      }
    } else if (currentSection) {
      crumbs.push({
        label: currentSection,
        onClick: currentSubSection ? () => onSubSectionChange(null, currentSectionName) : null,
      });
      if (currentSubSection) {
        crumbs.push({
          label: subSectionLabel(currentSubSection, currentSectionName),
          onClick: null,
        });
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
                MdArrowBack,
              ],
              [
                t('common.navigation.forward'),
                t('common.navigation.navigate_forward'),
                onForward,
                !canGoForward,
                MdArrowForward,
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
                    <MdChevronRight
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
        <Hint label={t('modals.welcome.buttons.close')}>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('modals.welcome.buttons.close')}
            className={cn(iconButton, 'rounded-[12px] p-[0.4rem] duration-500')}
          >
            <MdClose className="text-[24px]" />
          </button>
        </Hint>
      </div>
    </div>
  );
}

export default ModalTopBar;
