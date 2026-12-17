/**
 * Link to the suggestions and bug report form (Typeform).
 *
 * The game version, the device and the language travel in the URL hash, which is
 * how Typeform fills hidden fields. They only show up in the answers once hidden
 * fields with the same names (version, platform, lang) exist in the form;
 * until then Typeform ignores them. Nothing personal is sent.
 */

import { isStandalone } from './pwa';

export const FEEDBACK_FORM_URL = 'https://form.typeform.com/to/u5HwkC4j';

export interface FeedbackContext {
  version: string;
  platform: string;
  lang: string;
}

export function feedbackUrl(ctx: Partial<FeedbackContext>): string {
  // encodeURIComponent, not URLSearchParams: Typeform reads "+" literally, not as a space.
  const hash = (['version', 'platform', 'lang'] as const)
    .filter((key) => ctx[key])
    .map((key) => `${key}=${encodeURIComponent(ctx[key]!.slice(0, 120))}`)
    .join('&');
  return hash ? `${FEEDBACK_FORM_URL}#${hash}` : FEEDBACK_FORM_URL;
}

export interface DeviceInfo {
  userAgent: string;
  maxTouchPoints: number;
  viewportWidth: number;
  /** How the player is playing right now: keyboard, touch or pad. */
  input?: string;
  installed?: boolean;
}

/** Short, readable device summary, e.g. "Windows · Chrome · desktop · keyboard". */
export function describePlatform(d: DeviceInfo): string {
  const ua = d.userAgent;
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && d.maxTouchPoints > 1);
  const os = /iPhone|iPod/.test(ua)
    ? 'iOS'
    : ipad
      ? 'iPadOS'
      : /Android/.test(ua)
        ? 'Android'
        : /Windows/.test(ua)
          ? 'Windows'
          : /CrOS/.test(ua)
            ? 'ChromeOS'
            : /Mac OS X|Macintosh/.test(ua)
              ? 'macOS'
              : /Linux/.test(ua)
                ? 'Linux'
                : 'other';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/.test(ua)
      ? 'Opera'
      : /SamsungBrowser/.test(ua)
        ? 'Samsung Internet'
        : /Firefox\/|FxiOS/.test(ua)
          ? 'Firefox'
          : /Chrome\/|CriOS/.test(ua)
            ? 'Chrome'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'other';
  const touch = d.maxTouchPoints > 0;
  const form = ipad || (touch && d.viewportWidth >= 768 && /Android/.test(ua) && !/Mobile/.test(ua))
    ? 'tablet'
    : /iPhone|iPod|Mobile/.test(ua)
      ? 'phone'
      : 'desktop';
  const parts = [os, browser, form];
  if (d.input) parts.push(d.input);
  if (d.installed) parts.push('app');
  return parts.join(' · ');
}

/** The form link for this browser, with version, device and language filled in. */
export function currentFeedbackUrl(lang: string, installed = isStandalone()): string {
  if (typeof navigator === 'undefined') return FEEDBACK_FORM_URL;
  return feedbackUrl({
    version: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : undefined,
    lang,
    platform: describePlatform({
      userAgent: navigator.userAgent,
      maxTouchPoints: navigator.maxTouchPoints ?? 0,
      viewportWidth: window.innerWidth,
      input:
        document.body?.dataset.input === 'pad'
          ? 'pad'
          : window.matchMedia?.('(pointer: coarse)').matches
            ? 'touch'
            : 'keyboard',
      installed,
    }),
  });
}
