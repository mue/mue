import { CheckIcon, DownloadIcon, RefreshCwIcon, Undo2Icon } from 'lucide-react';
import { useLayoutEffect, useState } from 'react';

import logo from '@/assets/icons/mue_about.png';
import { ResetModal } from '@/components/modals/reset-modal';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { LINKS, VERSION } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { reportError } from '@/lib/report-error';
import { getSetting } from '@/lib/settings';
import { flushStorage, storageLoaded } from '@/lib/storage/persisted';

import { leaveFirstPaint } from '@/features/background/api/first-paint/first-paint';
import { getLibrary } from '@/features/marketplace/library';
import { exportSettings } from '@/features/settings/api/files/export';
import { applyTheme } from '@/features/settings/api/look/apply-look';

const quiet =
  'cursor-pointer rounded-[4px] border-0 bg-transparent p-0 text-muted-foreground no-underline transition-colors duration-150 [font:inherit] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default';

const describe = (error: unknown) => {
  const message = String(error);
  const stack = error instanceof Error ? (error.stack ?? '') : '';
  const trace = stack.includes(message) ? stack : `${message}\n${stack}`;

  return `Mue ${VERSION}\n${navigator.userAgent}\n\n${trace}`.trim();
};

export function CriticalError({ error }: { error: unknown }) {
  const t = useT();

  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [report, setReport] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [resetting, setResetting] = useState(false);

  const details = describe(error);
  const loaded = storageLoaded();

  useLayoutEffect(() => {
    applyTheme(getSetting('app'));
    leaveFirstPaint();
  }, []);

  const backUp = () => {
    void exportSettings();
    setSaved(true);
  };

  const leave = async () => {
    const { leaveSetup } = await import('@/features/setups/api/go-back/go-back');

    leaveSetup();
    await flushStorage();
    window.location.reload();
  };

  const copy = async () => {
    await navigator.clipboard.writeText(details).catch(() => {});
    setCopied(true);
  };

  const send = async () => {
    setReport('sending');

    try {
      await reportError(error);
      setReport('sent');
    } catch {
      setReport('failed');
    }
  };

  const reported = report === 'sent';

  return (
    <main className="criticalError fixed inset-0 z-50 box-border grid place-items-center overflow-y-auto bg-background p-6 text-foreground">
      <div className="flex w-full max-w-[460px] flex-col gap-5">
        <img src={logo} alt="" draggable={false} className="size-14" />

        <div className="flex flex-col gap-2">
          <h1 className="m-0 text-[28px] leading-[1.2] font-bold tracking-[-0.03em]">
            {t('app.critical_error.title')}
          </h1>

          <p className="m-0 text-[15px] leading-normal text-pretty text-muted-foreground">
            {t('app.critical_error.message')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="primary"
            icon={<RefreshCwIcon />}
            label={t('app.critical_error.reload')}
            onClick={() => window.location.reload()}
          />

          {loaded && getLibrary().presetBackup && (
            <Button
              icon={<Undo2Icon />}
              label={t('app.critical_error.leave_setup')}
              onClick={leave}
            />
          )}

          {loaded && (
            <Button
              icon={saved ? <CheckIcon /> : <DownloadIcon />}
              label={t(`app.critical_error.${saved ? 'saved' : 'save'}`)}
              onClick={backUp}
            />
          )}
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
          <button
            type="button"
            className={quiet}
            disabled={report === 'sending' || reported}
            onClick={send}
          >
            {t(`app.critical_error.${reported ? 'sent' : 'report'}`)}
          </button>

          <button type="button" className={quiet} onClick={copy}>
            {t(`app.critical_error.${copied ? 'copied' : 'copy'}`)}
          </button>

          <a className={quiet} href={LINKS.discord} target="_blank" rel="noopener noreferrer">
            {t('app.critical_error.support_discord')}
          </a>

          {loaded && (
            <button type="button" className={quiet} onClick={() => setResetting(true)}>
              {t('settings.advanced.data.reset.title')}
            </button>
          )}
        </div>

        {report === 'failed' && (
          <p role="alert" className="m-0 text-[14px] text-destructive">
            {t('app.critical_error.report_failed')}
          </p>
        )}
      </div>

      <Modal
        open={resetting}
        onClose={() => setResetting(false)}
        title={t('settings.advanced.reset.title')}
      >
        <ResetModal modalClose={() => setResetting(false)} />
      </Modal>
    </main>
  );
}
