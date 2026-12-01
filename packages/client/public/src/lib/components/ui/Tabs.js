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
 * Recessed 3D Liquid Glass Segmented Control with sculpted optical active lens
 * and >= 44px horizontally swipeable touch hitboxes.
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
      className=${`glass-track flex items-center gap-1 p-1.5 rounded-2xl overflow-x-auto no-scrollbar snap-x touch-pan-x ${className}`.trim()}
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
            className=${`flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 snap-start cursor-pointer transition-[background-color,color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] ${
              active
                ? 'glass-lens text-[var(--text-primary)]'
                : 'border border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>${opt.label}</span>
            ${typeof opt.count === 'number' &&
            html`<span className="font-mono text-xs opacity-75 tabular-nums">${opt.count}</span>`}
          </button>
        `;
      })}
    </div>
  `;
}
