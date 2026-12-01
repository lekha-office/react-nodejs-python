// @ts-check
import { html } from '../../html.js';

/**
 * @typedef {'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive'} ButtonVariant
 * @typedef {'md' | 'lg' | 'icon'} ButtonSize
 */

const VARIANT_CLASSES = {
  primary: 'glass-btn-primary',
  secondary: 'glass-btn-secondary hover:bg-[var(--bg-hover)]',
  outline: 'glass-btn-outline hover:bg-[var(--bg-surface-strong)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border-transparent active:bg-[var(--bg-hover)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
  destructive: 'glass-btn-destructive',
};

/**
 * Every touch button enforces >= 44px touch target height (48px for large/primary CTAs).
 */
const SIZE_CLASSES = {
  md: 'min-h-[44px] px-4 py-2.5 text-sm rounded-2xl',
  lg: 'min-h-[48px] px-5 py-3 text-base rounded-2xl',
  icon: 'min-h-[44px] min-w-[44px] p-2.5 text-sm rounded-2xl',
};

/**
 * Touch-optimized 3D Liquid Glass Button primitive enforcing >= 44x44px hitboxes
 * and smooth GPU-composited tactile depth response.
 * @param {{
 *   variant?: ButtonVariant;
 *   size?: ButtonSize;
 *   type?: 'button' | 'submit' | 'reset';
 *   disabled?: boolean;
 *   className?: string;
 *   onClick?: (e: MouseEvent) => void;
 *   title?: string;
 *   'aria-label'?: string;
 *   'data-testid'?: string;
 *   children?: unknown;
 * }} props
 */
export function Button({
  variant = 'outline',
  size = 'md',
  type = 'button',
  disabled = false,
  className = '',
  onClick,
  title,
  'aria-label': ariaLabel,
  'data-testid': dataTestId,
  children,
}) {
  const classes = [
    'glass-btn inline-flex items-center justify-center gap-2 border font-semibold leading-none',
    'whitespace-nowrap shrink-0 select-none cursor-pointer touch-manipulation',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.outline,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return html`
    <button
      type=${type}
      disabled=${disabled}
      className=${classes}
      onClick=${onClick}
      title=${title}
      aria-label=${ariaLabel}
      data-testid=${dataTestId}
    >
      ${children}
    </button>
  `;
}
