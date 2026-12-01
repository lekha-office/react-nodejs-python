// @ts-check
import { html } from '../../html.js';

/**
 * Tactile 3D Liquid Glass Switch wrapped in a >= 44px thumb-friendly tap target
 * with a glossy sculpted thumb sphere and spring translation.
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
      className="inline-flex items-center justify-center min-h-[44px] min-w-[56px] p-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.95] transition-transform duration-150"
    >
      <span
        aria-hidden="true"
        className=${`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-[background-color,border-color,box-shadow] duration-200 ${
          checked
            ? 'bg-[var(--color-primary)] border-[var(--color-primary)] shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)]'
            : 'glass-track'
        }`}
      >
        <span
          className=${`glass-switch-thumb pointer-events-none block h-6 w-6 rounded-full transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
            checked ? 'translate-x-7' : 'translate-x-1'
          }`}
        ></span>
      </span>
    </button>
  `;
}
