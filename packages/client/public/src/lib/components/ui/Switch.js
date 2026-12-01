// @ts-check
import { html } from '../../html.js';

/**
 * Large tactile Switch toggle wrapped in a >= 44px thumb-friendly tap target.
 * @param {{
 *   checked: boolean;
 *   onCheckedChange: (checked: boolean) => void;
 *   ariaLabel: string;
 *   disabled?: boolean;
 *   id?: string;
 *   'data-testid'?: string;
 * }} props
 */
export function Switch({
  checked,
  onCheckedChange,
  ariaLabel,
  disabled = false,
  id,
  'data-testid': dataTestId,
}) {
  return html`
    <button
      id=${id}
      type="button"
      role="switch"
      aria-checked=${checked}
      aria-label=${ariaLabel}
      disabled=${disabled}
      data-testid=${dataTestId}
      onClick=${() => onCheckedChange(!checked)}
      className="inline-flex items-center justify-center min-h-[44px] min-w-[56px] p-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <span
        aria-hidden="true"
        className=${`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border border-transparent transition-colors duration-150 ${
          checked ? 'bg-[var(--color-primary)]' : 'bg-[var(--border-strong)]'
        }`}
      >
        <span
          className=${`pointer-events-none block h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-7' : 'translate-x-1'
          }`}
        ></span>
      </span>
    </button>
  `;
}
