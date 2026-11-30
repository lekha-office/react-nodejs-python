// @ts-check
import { useEffect } from 'react';
import { html } from '../../html.js';
import { Icon } from '../Icon.js';

/**
 * Accessible Radix-style Dialog modal primitive with Escape key and backdrop dismissal.
 * @param {{
 *   open: boolean;
 *   onClose: () => void;
 *   title: string;
 *   description?: string;
 *   maxWidthClass?: string;
 *   children?: unknown;
 * }} props
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  maxWidthClass = 'max-w-md',
  children,
}) {
  useEffect(() => {
    if (!open) return;
    /** @param {KeyboardEvent} e */
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return html`
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--overlay-scrim)] backdrop-blur-[2px] animate-fade-in"
      onClick=${(/** @type {MouseEvent} */ e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label=${title}
    >
      <div
        className=${`w-full ${maxWidthClass} rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-[var(--shadow-popover)] animate-dialog-in`}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[var(--border-color)]">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              ${title}
            </h2>
            ${description &&
            html`<p className="text-sm text-[var(--text-muted)] mt-1">${description}</p>`}
          </div>
          <button
            type="button"
            onClick=${onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0 transition-colors"
          >
            <${Icon} name="x" size=${16} />
          </button>
        </div>
        <div className="p-6">${children}</div>
      </div>
    </div>
  `;
}
