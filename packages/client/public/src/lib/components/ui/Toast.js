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
 * Floating 3D Liquid Glass Toast stack positioned above the fixed bottom tab bar
 * with >= 44px dismiss tap targets.
 */
export function Toaster() {
  const toasts = useStore(toastCtrl);
  const errors = useStore(errorCtrl);

  if (toasts.length === 0 && errors.length === 0) return null;

  return html`
    <div
      className="fixed bottom-[76px] left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-5 z-40 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      ${errors.map(
        (err) => html`
          <div
            key=${err.id}
            role="alert"
            data-message-type="error"
            className="glass-toast selectable-text pointer-events-auto rounded-2xl border-[var(--color-danger)]/40 pl-4 pr-2 py-2 flex items-center gap-3 animate-toast-in"
          >
            <${Icon} name="alert-circle" size=${18} className="text-[var(--color-danger)] shrink-0" />
            <p className="text-sm font-medium text-[var(--text-primary)] break-words flex-1 min-w-0 py-1">
              ${err.message}
            </p>
            <button
              type="button"
              onClick=${() => errorCtrl.dismiss(err.id)}
              aria-label="Dismiss error"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-[var(--text-muted)] active:scale-[0.94] active:bg-[var(--bg-hover)] cursor-pointer shrink-0 transition-[background-color,transform] duration-150"
            >
              <${Icon} name="x" size=${16} />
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
            data-message-type="notification"
            className="glass-toast selectable-text pointer-events-auto rounded-2xl pl-4 pr-2 py-2 flex items-center gap-3 animate-toast-in"
          >
            <${Icon} name=${meta.name} size=${18} className=${`${meta.color} shrink-0`} />
            <div className="min-w-0 flex-1 py-1">
              <p className="text-sm font-semibold text-[var(--text-primary)]">${toast.title}</p>
              ${toast.description &&
              html`<p className="text-xs text-[var(--text-muted)] mt-0.5">${toast.description}</p>`}
            </div>
            <button
              type="button"
              onClick=${() => toastCtrl.dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-[var(--text-muted)] active:scale-[0.94] active:bg-[var(--bg-hover)] cursor-pointer shrink-0 transition-[background-color,transform] duration-150"
            >
              <${Icon} name="x" size=${16} />
            </button>
          </div>
        `;
      })}
    </div>
  `;
}
