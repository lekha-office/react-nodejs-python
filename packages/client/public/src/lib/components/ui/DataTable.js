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
 * High-density TanStack-inspired key-value data table with tabular figures
 * and subtle hairline row dividers (compact 40px rows).
 * @param {{ rows: KeyValueRow[]; ariaLabel?: string }} props
 */
export function DataTable({ rows, ariaLabel = 'Data table' }) {
  return html`
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse" aria-label=${ariaLabel}>
        <tbody className="divide-y divide-[var(--border-color)]">
          ${rows.map(
            (row) => html`
              <tr key=${row.label} className="transition-colors hover:bg-[var(--bg-subtle)]/60">
                <th
                  scope="row"
                  className="py-2.5 pr-4 text-left font-normal text-[var(--text-muted)] whitespace-nowrap"
                >
                  ${row.label}
                </th>
                <td
                  className=${`py-2.5 pl-4 text-right font-medium tabular-nums break-words ${
                    row.mono ? 'font-mono text-xs' : ''
                  } ${TONE_CLASS[row.tone || 'default']}`}
                >
                  <span>${row.value}</span>
                  ${row.hint &&
                  html`<span className="ml-2 text-xs font-normal text-[var(--text-muted)]">· ${row.hint}</span>`}
                </td>
              </tr>
            `
          )}
        </tbody>
      </table>
    </div>
  `;
}
