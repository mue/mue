import { Suspense, lazy, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import Modal from 'react-modal';
import { Dialog } from 'radix-ui';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import EventBus from '@/lib/eventbus';
import { shouldAutoOpenModal } from '@/lib/deep-linking';
import { install } from '@/features/marketplace/api/install';
import { Preview } from '@/features/welcome/preview';
import { Navbar } from '@/features/navbar/navbar';
import { useRouterBridge } from '@/app/router/router-bridge';

const Welcome = lazy(() => import('@/features/welcome/welcome'));
const loadMainModal = () => import('@/features/main-modal/main-modal');
const MainModal = lazy(() => loadMainModal().then((module) => ({ default: module.default })));

const defaultPackId = '0c8a5bdebd13';
const closeDuration = 400;

const readList = (key: string): unknown[] => JSON.parse(localStorage.getItem(key) || '[]');

const installDefaultPack = async () => {
  if (
    localStorage.getItem('offlineMode') === 'true' ||
    readList('installed').some((item) => (item as { id: string }).id === defaultPackId) ||
    readList('uninstalledPacks').includes(defaultPackId)
  ) {
    return false;
  }

  try {
    const response = await fetch(
      `${variables.constants.API_URL}/marketplace/item/${defaultPackId}`,
    );
    const { data } = await response.json();
    install(data.type, data, false, true);
    window.dispatchEvent(new Event('installedAddonsChanged'));
    return true;
  } catch (error) {
    console.error('Failed to install default pack:', error);
    return false;
  }
};

const insideLegacyModal = (target: EventTarget | null) =>
  target instanceof Element && target.closest('.ReactModalPortal') !== null;

const NON_TEXT_INPUTS = new Set([
  'checkbox',
  'radio',
  'range',
  'button',
  'submit',
  'reset',
  'color',
]);

const editingText = (target: EventTarget | null) =>
  (target instanceof HTMLInputElement && !NON_TEXT_INPUTS.has(target.type)) ||
  target instanceof HTMLTextAreaElement ||
  (target instanceof HTMLElement && target.isContentEditable);

export function Modals() {
  const t = useT();
  const location = useLocation();
  const navigate = useNavigate();
  const { deepLinkData } = useRouterBridge();

  const [mainModal, setMainModal] = useState(false);

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 1));
    idle(() => void loadMainModal());
  }, []);
  const [welcomeModal, setWelcomeModal] = useState(false);
  const [preview, setPreview] = useState(false);
  const [closing, setClosing] = useState(false);

  const routed = location.pathname !== '/';
  const linkedTab = deepLinkData?.tab;

  useEffect(() => {
    if (closing || welcomeModal) return;

    const timer = setTimeout(() => {
      if (routed && !mainModal) {
        setMainModal(true);
        if (linkedTab) variables.stats.postEvent('modal', `Opened via deep link: ${linkedTab}`);
      } else if (!routed && mainModal) {
        setMainModal(false);
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [routed, mainModal, linkedTab, closing, welcomeModal]);

  useEffect(() => {
    const welcomePending = localStorage.getItem('showWelcome') === 'true';
    const noIntro = window.location.search === '?nointro=true';

    if (welcomePending && shouldAutoOpenModal()) {
      navigate('/');
      setMainModal(false);
      setWelcomeModal(true);
      setPreview(false);
      return;
    }

    if (welcomePending && !noIntro) {
      setMainModal(false);
      setWelcomeModal(true);
      variables.stats.postEvent('modal', 'Opened welcome');
    }

    if (noIntro && welcomePending) {
      localStorage.setItem('showWelcome', 'false');
      EventBus.emit('refresh', 'widgets');
      EventBus.emit('refresh', 'backgroundwelcome');
    }

    if (!shouldAutoOpenModal() && !noIntro) {
      localStorage.setItem('showReminder', 'false');
    }

    if (localStorage.getItem('showWelcome') !== 'true') {
      installDefaultPack().then((installed) => {
        if (installed) EventBus.emit('refresh', 'quote');
      });
    }

    const openMain = (data: string) => {
      if (data !== 'openMainModal') return;
      navigate('/settings');
      setMainModal(true);
    };

    EventBus.on('modal', openMain);
    return () => EventBus.off('modal', openMain);
  }, [navigate]);

  const closeWelcome = async () => {
    localStorage.setItem('showWelcome', 'false');
    localStorage.setItem('justCompletedWelcome', 'true');
    setWelcomeModal(false);
    await installDefaultPack();
    EventBus.emit('refresh', 'widgetsWelcomeDone');
    EventBus.emit('refresh', 'widgets');
  };

  const previewWelcome = () => {
    localStorage.setItem('showWelcome', 'false');
    localStorage.setItem('welcomePreview', 'true');
    localStorage.setItem('justCompletedWelcome', 'true');
    setWelcomeModal(false);
    setPreview(true);
    EventBus.emit('refresh', 'widgetsWelcome');
  };

  const openMain = () => {
    setMainModal(true);
    variables.stats.postEvent('modal', 'Opened main');
    navigate('/settings');
  };

  const closeMain = () => {
    setMainModal(false);
    setClosing(true);
    navigate('/');
    setTimeout(() => setClosing(false), closeDuration);
  };

  return (
    <>
      {!welcomeModal && (
        <Navbar
          openModal={(modal) => {
            if (modal === 'mainModal') openMain();
          }}
        />
      )}
      <Dialog.Root open={mainModal} onOpenChange={(open) => !open && closeMain()} modal={false}>
        <Dialog.Portal>
          <div
            aria-hidden="true"
            data-state={mainModal ? 'open' : 'closed'}
            onClick={closeMain}
            className="fixed inset-0 z-99 duration-400 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
          />
          <Dialog.Content
            id="modal"
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              (event.currentTarget as HTMLElement).focus();
            }}
            onInteractOutside={(event) => event.preventDefault()}
            onEscapeKeyDown={(event) => {
              if (insideLegacyModal(event.target) || editingText(event.target))
                event.preventDefault();
            }}
            className="mainModal fixed top-1/2 flex items-start left-1/2 z-99 h-[80vh] w-[clamp(60vw,1400px,90vw)] -translate-1/2 overflow-hidden rounded-[12px] bg-background text-glass-foreground shadow-[0_0_20px_rgb(0_0_0/30%)] outline-none backdrop-blur-[16px] backdrop-saturate-180 select-none duration-400 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          >
            <Dialog.Title className="sr-only">{t('modals.main.navbar.settings')}</Dialog.Title>
            <Suspense fallback={null}>
              <MainModal modalClose={closeMain} deepLinkData={deepLinkData} />
            </Suspense>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Modal
        closeTimeoutMS={300}
        onRequestClose={() => closeWelcome()}
        isOpen={welcomeModal}
        className="Modal welcomemodal mainModal bg-background"
        overlayClassName="Overlay welcomeOverlay"
        shouldCloseOnOverlayClick={false}
        ariaHideApp={false}
      >
        <Suspense fallback={<div />}>
          <Welcome modalClose={() => closeWelcome()} modalSkip={() => previewWelcome()} />
        </Suspense>
      </Modal>
      {preview && <Preview setup={() => window.location.reload()} />}
    </>
  );
}

export default Modals;
