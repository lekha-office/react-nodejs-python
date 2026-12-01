// @ts-check
import { html } from '../../html.js';
import { Icon } from '../Icon.js';

/**
 * Mobile & touchscreen interactive liquid glass list row (62px+ height, full-width tap target,
 * 40px sculpted glass icon tile, clean unboxed metadata, trailing chevron or custom accessory).
 * @param {{
 *   icon?: import('../Icon.js').IconName;
 *   iconTone?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
 *   title: string;
 *   subtitle?: string;
 *   trailing?: unknown;
 *   showChevron?: boolean;
 *   onClick?: () => void;
 *   'data-testid'?: string;
 * }} props
 */
export function TouchRow({
  icon,
  iconTone = 'default',
  title,
  subtitle,
  trailing,
  showChevron = false,
  onClick,
  'data-testid': dataTestId,
}) {
  const iconBg = {
    default: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--glass-border)]',
    primary: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/20',
    success: 'bg-[var(--color-success-soft)] text-[var(--color-success)] border-[var(--color-success)]/20',
    warning: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-[var(--color-warning)]/20',
    danger: 'bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-[var(--color-danger)]/20',
  }[iconTone];

  const inner = html`
    <div className="flex items-center gap-3.5 min-w-0 flex-1">
      ${icon &&
      html`
        <span
          className=${`inline-flex items-center justify-center w-10 h-10 rounded-2xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] shrink-0 ${iconBg}`}
        >
          <${Icon} name=${icon} size=${18} />
        </span>
      `}
      <div className="min-w-0 flex-1 text-left">
        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">${title}</p>
        ${subtitle &&
        html`<p className="text-xs text-[var(--text-muted)] truncate mt-0.5">${subtitle}</p>`}
      </div>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      ${trailing}
      ${showChevron &&
      html`<${Icon} name="chevron-right" size=${18} className="text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5" />`}
    </div>
  `;

  if (onClick) {
    return html`
      <button
        type="button"
        onClick=${onClick}
        data-testid=${dataTestId}
        className="group w-full min-h-[62px] px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition-[background-color,transform] duration-150 active:scale-[0.99] active:bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle)]/60"
      >
        ${inner}
      </button>
    `;
  }

  return html`
    <div
      data-testid=${dataTestId}
      className="w-full min-h-[62px] px-4 py-3 flex items-center justify-between gap-3"
    >
      ${inner}
    </div>
  `;
}
