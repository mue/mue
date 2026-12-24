import { XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from 'zustand';

import { Row } from '@/components/settings/row';
import { Button } from '@/components/ui/button';
import { useT } from '@/lib/i18n';
import { setSetting, settingsStore, useSetting } from '@/lib/settings';

import { comboOf, comboText, isBrowserKey } from '@/features/keybinds/keys';
import { KEYBIND_ACTIONS, type KeybindAction } from '@/features/keybinds/settings';

export function KeybindRow({ action }: { action: KeybindAction }) {
  const t = useT();
  const combo = useSetting(`keybinds.${action}`);

  const clash = useStore(settingsStore, ({ keybinds }) =>
    KEYBIND_ACTIONS.find((other) => other !== action && combo && keybinds[other] === combo),
  );

  const [recording, setRecording] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);

  useEffect(() => {
    if (!recording) {
      return;
    }

    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    const stop = () => setRecording(false);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        stop();
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();

      const pressed = event.repeat ? null : comboOf(event);

      if (pressed && isBrowserKey(pressed)) {
        setRefused(pressed);
      } else if (pressed) {
        setSetting(`keybinds.${action}`, pressed);
      }

      if (pressed || event.key === 'Escape') {
        stop();
      }
    };

    window.addEventListener('keydown', onKeyDown, options);
    window.addEventListener('pointerdown', stop, options);
    window.addEventListener('blur', stop, { signal: listeners.signal });

    return () => listeners.abort();
  }, [recording, action]);

  const record = () => {
    setRefused(null);
    setRecording(true);
  };

  const name = t(`settings.keybinds.actions.${action}`);

  const problem = refused
    ? t('settings.keybinds.browser_key', { keys: comboText(refused) })
    : clash && t('settings.keybinds.clash', { name: t(`settings.keybinds.actions.${clash}`) });

  const text = recording
    ? t('settings.keybinds.recording')
    : combo
      ? comboText(combo)
      : t('settings.keybinds.unset');

  return (
    <Row
      title={name}
      description={problem && <span role="alert">{problem}</span>}
      reset={`keybinds.${action}`}
      onReset={() => setRefused(null)}
    >
      <Button
        onClick={record}
        label={
          <>
            <span className="sr-only">{name}</span>
            <span aria-live="polite">{text}</span>
          </>
        }
      />

      {combo && (
        <Button
          type="icon"
          icon={<XIcon />}
          tooltipTitle={t('settings.keybinds.remove', { name })}
          onClick={() => setSetting(`keybinds.${action}`, '')}
        />
      )}
    </Row>
  );
}
