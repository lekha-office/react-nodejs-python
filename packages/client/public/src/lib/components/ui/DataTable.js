// @ts-check
import { html } from '../../html.js';

/**
 * @typedef {{
 *   label: string;
 *   value: string | number;
 *   mono?: boolean;
 *   tone?: 'default' | 'success' | 'warning' | 'danger' | 'accent';
 *   hint?: string;
 * }} KeyValueRow
 */

const TONE_CLASS = {
  default: 'text-[var(--text-primary)]',
  success: 'text-[var(--color-success)]',
  warning: 'text-[var(--color-warning)]',
  danger: 'text-[var(--color-danger)]',
  accent: 'text-[var(--color-primary)]',
};

/**
 * Touchscreen-friendly key-value specification list with generous >= 48px row height
 * and right-aligned tabular figures.
 * @param {{ rows: KeyValueRow[]; ariaLabel?: string }} props
 */
export function DataTable({ rows, ariaLabel = 'Data list' }) {
  return html`
    <dl className="divide-y divide-[var(--border-hairline)] text-sm" aria-label=${ariaLabel}>
      ${rows.map(
        (row) => html`
          <div
            key=${row.label}
            className="min-h-[48px] py-3 flex items-center justify-between gap-4"
          >
            <dt className="text-[var(--text-muted)] shrink-0">${row.label}</dt>
            <dd
              className=${`text-right font-semibold tabular-nums break-words min-w-0 ${
                row.mono ? 'font-mono text-xs' : 'text-sm'
              } ${TONE_CLASS[row.tone || 'default']}`}
            >
              <span>${row.value}</span>
              ${row.hint &&
              html`<span className="ml-1.5 text-xs font-normal text-[var(--text-muted)]">· ${row.hint}</span>`}
            </dd>
          </div>
        `
      )}
    </dl>
  `;
}
