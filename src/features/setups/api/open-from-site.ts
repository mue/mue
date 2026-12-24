import { decodeSetup } from '@mue/widget-kit/link';
import { kindOf } from '@mue/widget-kit/setup';

const SITE = 'https://muetab.com';

export type SiteMessage = { type?: unknown; code?: unknown } | null | undefined;

function isShareCode(code: unknown): code is string {
  if (typeof code !== 'string') {
    return false;
  }

  try {
    return kindOf(decodeSetup(code).setup) !== 'nothing';
  } catch {
    return false;
  }
}

export function previewPath(message: SiteMessage, origin: string | undefined) {
  return origin === SITE && message?.type === 'mue:share' && isShareCode(message.code)
    ? (`/newtab.html#/setup/${message.code}` as const)
    : null;
}
