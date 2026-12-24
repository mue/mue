import {
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  LifeBuoyIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SendIcon,
  Undo2Icon,
} from 'lucide-react';
import { useLayoutEffect, useState } from 'react';

import logo from '@/assets/icons/mue_about.png';
import { ResetModal } from '@/components/modals/reset-modal';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { DISCORD_SERVER, VERSION } from '@/config/constants';
import { useT } from '@/lib/i18n';
import { reportError } from '@/lib/report-error';
import { getSetting } from '@/lib/settings';
import { flushStorage, storageLoaded } from '@/lib/storage/persisted';

import { getLibrary } from '@/features/marketplace/library';
import { exportSettings } from '@/features/settings/api/export';
import { applyTheme } from '@/features/settings/api/load';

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

  useLayoutEffect(() => applyTheme(getSetting('app.theme')), []);

  const backUp = () => {
    exportSettings();
    setSaved(true);
  };

  const leave = async () => {
    const { leaveSetup } = await import('@/features/setups/api/start-setup');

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
      <div className="flex w-full max-w-[520px] flex-col gap-6">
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

          <Button
            icon={reported ? <CheckIcon /> : <SendIcon />}
            label={t(`app.critical_error.${reported ? 'sent' : 'report'}`)}
            disabled={report === 'sending' || reported}
            onClick={send}
          />

          <Button
            type="linkButton"
            icon={<LifeBuoyIcon />}
            label={t('app.critical_error.support_discord')}
            href={`https://discord.gg/${DISCORD_SERVER}`}
          />
        </div>

        {report === 'failed' && (
          <p role="alert" className="m-0 text-[14px] text-destructive">
            {t('app.critical_error.report_failed')}
          </p>
        )}

        <details className="rounded-(--radius-panel) bg-card text-[14px] ring-1 ring-border">
          <summary className="cursor-pointer rounded-[inherit] px-4 py-3 font-medium focus-visible:ring-2 focus-visible:ring-ring">
            {t('app.critical_error.details')}
          </summary>

          <div className="flex flex-col items-start gap-3 px-4 pb-4">
            <pre className="m-0 box-border max-h-[200px] w-full overflow-auto rounded-[8px] bg-muted p-3 font-mono! text-[12px] leading-normal wrap-anywhere whitespace-pre-wrap select-text">
              {details}
            </pre>

            <Button
              icon={copied ? <CheckIcon /> : <CopyIcon />}
              label={t(`app.critical_error.${copied ? 'copied' : 'copy'}`)}
              onClick={copy}
            />
          </div>
        </details>

        {loaded && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 min-w-0 flex-1 basis-60 text-[14px] text-pretty text-muted-foreground">
              {t('app.critical_error.reset')}
            </p>

            <Button
              icon={<RotateCcwIcon />}
              label={t('settings.advanced.data.reset.title')}
              onClick={() => setResetting(true)}
            />
          </div>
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
