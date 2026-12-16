import { useEffect, useRef } from 'react';
import { useModalFocus } from '../hooks/useModalFocus';

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Small yes/no dialog. Focus starts on Cancel so a stray Enter never confirms
 * a destructive action; Escape cancels.
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useModalFocus(cancelRef);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onCancel();
      }
    };
    // Capture phase so the game's own Escape handling (pause) does not also fire.
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18120e]/80 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        className="w-full max-w-sm rounded-xl border border-[#8e6e53]/40 bg-[#241b15] p-6 text-[#f7efe4] shadow-2xl"
      >
        <h2
          id="confirm-dialog-title"
          className="text-xl font-semibold text-[#fff4e4]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {title}
        </h2>
        <p id="confirm-dialog-message" className="mt-2 text-xs leading-relaxed text-[#d4c2ae]">
          {message}
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#8e6e53]/40 px-4 py-2 text-xs font-medium text-[#d8c6b4] transition-colors hover:bg-[#32261e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff2df]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            data-testid="confirm-dialog-confirm"
            onClick={onConfirm}
            className="rounded-lg bg-[#e6a845] px-5 py-2 text-xs font-semibold text-[#1a110b] transition-colors hover:bg-[#f2ba5e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff2df]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
