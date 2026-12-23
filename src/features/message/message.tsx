import { useState } from 'react';

import { useSetting } from '@/lib/settings';

export function Message() {
  const enabled = useSetting('message.enabled');
  const zoom = useSetting('message.zoom');
  const messages = useSetting('message.messages');

  const [position] = useState(Math.random);

  const filled = messages.filter((message) => message.trim());
  const text = filled[Math.floor(position * filled.length)];

  if (!enabled || !text) {
    return null;
  }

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
