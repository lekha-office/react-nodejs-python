// @ts-check
import { html } from '../../html.js';
import { useStore } from '../../store.js';
import { toastCtrl } from '../../controllers/ToastCtrl.js';
import { errorCtrl } from '../../controllers/ErrorCtrl.js';
import { Icon } from '../Icon.js';

/** @param {import('../../controllers/ToastCtrl.js').ToastVariant} variant */
function getVariantIcon(variant) {
  switch (variant) {
    case 'success':
      return { name: /** @type {import('../Icon.js').IconName} */ ('check-circle'), color: 'text-[var(--color-success)]' };
    case 'warning':
      return { name: /** @type {import('../Icon.js').IconName} */ ('alert-circle'), color: 'text-[var(--color-warning)]' };
    case 'error':
      return { name: /** @type {import('../Icon.js').IconName} */ ('alert-circle'), color: 'text-[var(--color-danger)]' };
    default:
      return { name: /** @type {import('../Icon.js').IconName} */ ('info'), color: 'text-[var(--color-primary)]' };
  }
}

/**
 * Sonner-inspired floating notification viewport rendering both ToastCtrl notifications
 * and ErrorCtrl alerts cleanly without pushing page layout.
 */
export function Toaster() {
  const toasts = useStore(toastCtrl);
  const errors = useStore(errorCtrl);

  if (toasts.length === 0 && errors.length === 0) return null;

  return html`
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      ${errors.map(
        (err) => html`
          <div
            key=${err.id}
            role="alert"
            className="pointer-events-auto rounded-lg border border-[var(--color-danger)]/40 bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-popover)] flex items-start gap-3 animate-toast-in"
          >
            <${Icon} name="alert-circle" size=${16} className="text-[var(--color-danger)] shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--text-primary)] break-words">${err.message}</p>
            </div>
            <button
              type="button"
              onClick=${() => errorCtrl.dismiss(err.id)}
              aria-label="Dismiss error"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0 p-0.5"
            >
              <${Icon} name="x" size=${14} />
            </button>
          </div>
        `
      )}

      ${toasts.map((toast) => {
        const meta = getVariantIcon(toast.variant);
        return html`
          <div
            key=${toast.id}
            role="status"
            className="pointer-events-auto rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-popover)] flex items-start gap-3 animate-toast-in"
          >
            <${Icon} name=${meta.name} size=${16} className=${`${meta.color} shrink-0 mt-0.5`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--text-primary)]">${toast.title}</p>
              ${toast.description &&
              html`<p className="text-xs text-[var(--text-muted)] mt-0.5">${toast.description}</p>`}
            </div>
            <button
              type="button"
              onClick=${() => toastCtrl.dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0 p-0.5"
            >
              <${Icon} name="x" size=${14} />
            </button>
          </div>
        `;
      })}
    </div>
  `;
}
