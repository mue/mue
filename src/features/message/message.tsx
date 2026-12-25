import { useState } from 'react';

import { useSetting, useWidgetScope, useZoom } from '@/lib/settings';

const positions = new Map<string | null, number>();

const positionFor = (scope: string | null) => {
  const position = positions.get(scope) ?? Math.random();

  positions.set(scope, position);
  return position;
};

export function Message() {
  const scope = useWidgetScope();
  const enabled = useSetting('message.enabled');
  const zoom = useZoom('message.zoom');
  const messages = useSetting('message.messages');

  const [position] = useState(() => positionFor(scope));

  const filled = messages.filter((message) => message.trim());
  const text = filled[Math.floor(position * filled.length)];

  if (!enabled || !text) {
    return null;
  }

  return (
    <div
      data-part="text"
      className="message page-fade font-bold [unicode-bidi:plaintext] cursor-default select-none"
      style={{ fontSize: `${zoom / 100}em` }}
    >
      {text.split('\\n').map((line) => (
        <span key={line}>
          {line}
          <br />
        </span>
      ))}
    </div>
  );
}
