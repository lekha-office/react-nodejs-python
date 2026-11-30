// @ts-check
import { html } from '../../html.js';

/**
 * Accessible Radix-style Switch toggle component.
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
      className=${`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${
        checked ? 'bg-[var(--color-primary)]' : 'bg-[var(--border-strong)]'
      }`}
    >
      <span
        aria-hidden="true"
        className=${`pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      ></span>
    </button>
  `;
}
