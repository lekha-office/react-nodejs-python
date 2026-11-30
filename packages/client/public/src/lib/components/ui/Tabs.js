// @ts-check
import { html } from '../../html.js';

/**
 * @typedef {{
 *   value: string;
 *   label: string;
 *   count?: number;
 * }} TabOption
 */

/**
 * Radix-style interactive Segmented Tabs / Filter control.
 * Uses clean segmented background instead of pill badges.
 * @param {{
 *   options: TabOption[];
 *   value: string;
 *   onChange: (value: string) => void;
 *   ariaLabel?: string;
 *   className?: string;
 * }} props
 */
export function SegmentedTabs({ options, value, onChange, ariaLabel = 'View tabs', className = '' }) {
  return html`
    <div
      role="tablist"
      aria-label=${ariaLabel}
      className=${`inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-color)] max-w-full overflow-x-auto ${className}`.trim()}
    >
      ${options.map((opt) => {
        const active = opt.value === value;
        return html`
          <button
            key=${opt.value}
            type="button"
            role="tab"
            aria-selected=${active}
            onClick=${() => onChange(opt.value)}
            className=${`inline-flex items-center gap-1.5 min-h-[32px] px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-[background-color,color,box-shadow] duration-150 ${
              active
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>${opt.label}</span>
            ${typeof opt.count === 'number' &&
            html`<span className="font-mono text-[11px] opacity-75 tabular-nums">${opt.count}</span>`}
          </button>
        `;
      })}
    </div>
  `;
}
