// @ts-check
import { useEffect, useRef } from 'react';
import { html } from '../../html.js';
import { Icon } from '../Icon.js';

/**
 * Touch-native 3D Liquid Glass Bottom Sheet with centered drag handle,
 * swipe-down-to-dismiss gesture support, frosted backdrop scrim, and safe-area padding.
 * @param {{
 *   open: boolean;
 *   onClose: () => void;
 *   title: string;
 *   description?: string;
 *   footer?: unknown;
 *   'data-testid'?: string;
 *   children?: unknown;
 * }} props
 */
export function BottomSheet({
  open,
  onClose,
  title,
  description,
  footer,
  'data-testid': dataTestId,
  children,
}) {
  const dragStartY = useRef(/** @type {number | null} */ (null));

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

  /** @param {TouchEvent} e */
  function handleTouchStart(e) {
    if (e.touches && e.touches.length === 1) {
      dragStartY.current = e.touches[0].clientY;
    }
  }

  /** @param {TouchEvent} e */
  function handleTouchEnd(e) {
    if (dragStartY.current === null || !e.changedTouches || e.changedTouches.length === 0) return;
    const deltaY = e.changedTouches[0].clientY - dragStartY.current;
    dragStartY.current = null;
    if (deltaY > 72) {
      onClose();
    }
  }

  return html`
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[var(--overlay-scrim)] animate-fade-in"
      onClick=${(/** @type {MouseEvent} */ e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label=${title}
      data-testid=${dataTestId}
    >
      <div
        className="w-full max-w-md max-h-[85dvh] flex flex-col rounded-t-[28px] sm:rounded-3xl glass-sheet pb-safe animate-sheet-up"
        onTouchStart=${handleTouchStart}
        onTouchEnd=${handleTouchEnd}
      >
        <!-- Drag handle affordance (mobile) -->
        <div className="pt-3 pb-1 flex justify-center shrink-0 sm:hidden" aria-hidden="true">
          <div className="w-11 h-1.5 rounded-full bg-[var(--border-strong)]"></div>
        </div>

        <!-- Sheet header -->
        <div className="flex items-start justify-between gap-3 px-5 pt-2 pb-4 border-b border-[var(--border-hairline)] shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
              ${title}
            </h2>
            ${description &&
            html`<p className="text-sm text-[var(--text-muted)] mt-0.5">${description}</p>`}
          </div>
          <button
            type="button"
            onClick=${onClose}
            aria-label="Close sheet"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 -mt-1 rounded-2xl text-[var(--text-muted)] active:scale-[0.94] active:bg-[var(--bg-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer shrink-0 transition-[background-color,color,transform] duration-150"
          >
            <${Icon} name="x" size=${20} />
          </button>
        </div>

        <!-- Scrollable body -->
        <div className="flex-1 overflow-y-auto px-5 py-5">
          ${children}
        </div>

        <!-- Optional pinned thumb-zone footer -->
        ${footer &&
        html`
          <div className="px-5 py-4 border-t border-[var(--border-hairline)] shrink-0">
            ${footer}
          </div>
        `}
      </div>
    </div>
  `;
}
