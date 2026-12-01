// @ts-check
import { html } from '../../html.js';
import { Icon } from '../Icon.js';

/**
 * Mobile & touchscreen 3D Liquid Glass interactive list row (62px+ height, full-width tap target,
 * sculpted specular icon well, clean unboxed metadata, trailing chevron or custom accessory).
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
    default: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
    primary: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]',
    success: 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
    warning: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]',
    danger: 'bg-[var(--color-danger-soft)] text-[var(--color-danger)]',
  }[iconTone];

  const inner = html`
    <div className="flex items-center gap-3.5 min-w-0 flex-1">
      ${icon &&
      html`
        <span
          className=${`glass-icon-well inline-flex items-center justify-center w-10 h-10 rounded-2xl shrink-0 ${iconBg}`}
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
      html`<${Icon} name="chevron-right" size=${18} className="text-[var(--text-muted)]" />`}
    </div>
  `;

  if (onClick) {
    return html`
      <button
        type="button"
        onClick=${onClick}
        data-testid=${dataTestId}
        className="w-full min-h-[62px] px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition-[background-color,transform] duration-150 active:scale-[0.99] active:bg-[var(--bg-hover)] hover:bg-[var(--bg-hover)]"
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
