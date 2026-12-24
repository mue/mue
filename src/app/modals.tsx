import { Dialog } from 'radix-ui';
import { Suspense, useEffect, useEffectEvent, useRef, useState } from 'react';
import { navigate, useHashLocation } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { Modal } from '@/components/ui/modal';
import { appState, getAppState, setAppState } from '@/lib/app-state';
import { useT } from '@/lib/i18n';
import { lazyPage } from '@/lib/lazy-page';
import { requestNewBackground, setSetupDialog, setWelcomeStatus, uiStore } from '@/lib/ui';
import { editingText } from '@/utils/editing-text';
import { whenIdle } from '@/utils/when-idle';

import { useDeepLink } from '@/app/router';
import { KeybindHelp } from '@/features/keybinds/keybind-help';
import { postEvent } from '@/features/stats/api/stats';
import { Preview } from '@/features/welcome/preview';

const Tour = lazyPage(() => import('@/features/welcome/tour').then((m) => m.Tour));
const Welcome = lazyPage(() => import('@/features/welcome/welcome').then((m) => m.default));
const SetupDialogs = lazyPage(() =>
  import('@/features/setups/setup-dialogs').then((m) => m.SetupDialogs),
);
const MainModal = lazyPage(() => import('@/features/main-modal/main-modal').then((m) => m.default));

const closeDuration = 400;
const SETUP_LINK = /^\/(setup|share)\//;

const noIntro = () => window.location.search === '?nointro=true';
const startsWithWelcome = () => getAppState().showWelcome && !noIntro();

export function Modals() {
  const t = useT();
  const deepLinkData = useDeepLink();

  const [mainModal, setMainModal] = useState(false);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    whenIdle(() => {
      MainModal.preload()
        .then(() => import('@/features/main-modal/main-modal'))
        .then(({ preloadFirstPage }) => preloadFirstPage())
        .catch(() => {});
    });
  }, []);

  const [welcomeModal, setWelcomeModal] = useState(startsWithWelcome);
  const [preview, setPreview] = useState(false);
  const [closing, setClosing] = useState(false);

  const [path] = useHashLocation();
  const setupLink = SETUP_LINK.test(path) && !welcomeModal ? path : null;
  const setupsUsed = useStore(uiStore, (state) => state.setupsUsed);
  const setupOpen = useStore(uiStore, (state) => state.setupDialog !== null);
  const tour = useStore(appState, (state) => state.tour);

  useEffect(() => {
    if (setupLink) {
      setSetupDialog({ kind: 'link', text: `#${setupLink}` });
      navigate('/', { replace: true });
    }
  }, [setupLink]);

  const routed = deepLinkData !== null;
  const linkedTab = deepLinkData?.tab;
  const busy = path !== '/' || mainModal || welcomeModal || setupOpen;

  useEffect(() => {
    if (closing || welcomeModal) {
      return;
    }

    const timer = setTimeout(() => {
      if (routed && !mainModal) {
        setMainModal(true);

        if (linkedTab) {
          postEvent('modal', `Opened via deep link: ${linkedTab}`);
        }
      } else if (!routed && mainModal) {
        setMainModal(false);
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [routed, mainModal, linkedTab, closing, welcomeModal]);

  const startWelcome = useEffectEvent(() => {
    if (!getAppState().showWelcome) {
      return;
    }

    if (noIntro()) {
      setAppState({ showWelcome: false });
      requestNewBackground();
      return;
    }

    postEvent('modal', 'Opened welcome');

    if (routed) {
      navigate('/', { replace: true });
    }
  });

  useEffect(() => startWelcome(), []);

  const closeWelcome = () => {
    setAppState({ showWelcome: false });
    setWelcomeModal(false);
    setWelcomeStatus('done');
  };

  const startTour = () => {
    closeWelcome();
    setAppState({ tour: 'new' });
  };

  const previewWelcome = () => {
    setWelcomeModal(false);
    setPreview(true);
    setWelcomeStatus('preview');
  };

  const continueWelcome = () => {
    setPreview(false);
    setMainModal(false);
    navigate('/', { replace: true });
    setWelcomeModal(true);
    setWelcomeStatus(null);
  };

  const closeMain = () => {
    setMainModal(false);
    setClosing(true);
    navigate('/');
    setTimeout(() => setClosing(false), closeDuration);
  };

  return (
    <>
      <Dialog.Root open={mainModal} onOpenChange={(open) => !open && closeMain()} modal={false}>
        <Dialog.Portal>
          <div
            aria-hidden="true"
            data-state={mainModal ? 'open' : 'closed'}
            onClick={closeMain}
            className="fixed inset-0 z-99 duration-400 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] motion-reduce:animate-none data-[state=closed]:pointer-events-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
          />

          <Dialog.Content
            id="modal"
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => {
              opener.current = document.activeElement;
              event.preventDefault();
              (event.currentTarget as HTMLElement).focus();
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();

              if (opener.current instanceof HTMLElement) {
                opener.current.focus({ preventScroll: true });
              }
            }}
            onInteractOutside={(event) => event.preventDefault()}
            onEscapeKeyDown={(event) => {
              if (editingText(event.target)) {
                event.preventDefault();
              }
            }}
            className="mainModal fixed top-1/2 flex items-start left-1/2 z-99 h-[min(80vh,860px)] w-[min(1120px,90vw)] -translate-1/2 overflow-hidden rounded-[12px] max-md:h-dvh max-md:w-screen max-md:rounded-none [@media(max-height:500px)]:h-dvh bg-background text-glass-foreground shadow-[0_0_20px_rgb(0_0_0/30%)] outline-none select-none duration-400 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] motion-reduce:animate-none data-[state=closed]:pointer-events-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          >
            <Dialog.Title className="sr-only">{t('app.tabs.settings')}</Dialog.Title>

            <Suspense fallback={null}>
              <MainModal modalClose={closeMain} />
            </Suspense>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Modal
        open={welcomeModal}
        onClose={() => closeWelcome()}
        title={t('app.name')}
        className="welcomemodal bg-background data-[state=open]:zoom-in-100"
        overlayClassName="bg-black/60 duration-300"
        dismissible={false}
      >
        <Suspense fallback={<div />}>
          <Welcome modalClose={startTour} modalSkip={() => previewWelcome()} />
        </Suspense>
      </Modal>

      {setupsUsed && (
        <Suspense fallback={null}>
          <SetupDialogs />
        </Suspense>
      )}

      <KeybindHelp />

      {tour && !busy && (
        <Suspense fallback={null}>
          <Tour kind={tour} />
        </Suspense>
      )}

      {preview && <Preview setup={continueWelcome} />}
    </>
  );
}
