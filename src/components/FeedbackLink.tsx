import { MessageSquareText } from 'lucide-react';
import type { MouseEvent } from 'react';
import { useI18n } from '../i18n';
import { currentFeedbackUrl } from '../game/feedback';

interface FeedbackLinkProps {
  className?: string;
  /** Icon only on small screens (the text stays for screen readers). */
  compact?: boolean;
  /** Called when the browser refused the new tab (e.g. opened from a game controller). */
  onBlocked?: () => void;
  testId?: string;
}

/** "Send a suggestion or bug": opens the feedback form in a new tab, with version and device filled in. */
export function FeedbackLink({ className = '', compact = false, onBlocked, testId }: FeedbackLinkProps) {
  const { t, lang } = useI18n();

  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    // Build the link at click time so the input (keyboard, touch, pad) is the current one.
    const href = currentFeedbackUrl(lang);
    e.currentTarget.href = href;
    // Gamepad presses reach here through element.click(), which some browsers don't
    // count as a user gesture: open it ourselves to notice a blocked tab.
    if (e.isTrusted) return;
    e.preventDefault();
    const win = window.open(href, '_blank');
    if (win) win.opener = null;
    else onBlocked?.();
  };

  return (
    <a
      href={currentFeedbackUrl(lang)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={open}
      data-testid={testId}
      title={`${t.feedback.link} (${t.feedback.newTab})`}
      className={`inline-flex items-center gap-1.5 ${className}`}
    >
      <MessageSquareText aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span className={compact ? 'sr-only sm:not-sr-only' : undefined}>{t.feedback.link}</span>
      <span className="sr-only"> ({t.feedback.newTab})</span>
    </a>
  );
}
