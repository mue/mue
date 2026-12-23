import { useState } from 'react';
import { useSetting } from '@/lib/settings';

function pickRandom(messages: string[]) {
  return messages.length ? messages[Math.floor(Math.random() * messages.length)]! : '';
}

export function Message() {
  const enabled = useSetting('message.enabled');
  const zoom = useSetting('message.zoom');
  const messages = useSetting('message.messages');
  const [text] = useState(() => pickRandom(messages));

  if (!enabled || !text) return null;

  return (
    <h2 className="message m-0 cursor-default select-none" style={{ fontSize: `${zoom / 100}em` }}>
      {text.split('\\n').map((line) => (
        <span key={line}>
          {line}
          <br />
        </span>
      ))}
    </h2>
  );
}

export default Message;
