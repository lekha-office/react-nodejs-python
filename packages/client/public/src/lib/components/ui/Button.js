// @ts-check
import { html } from '../../html.js';

/**
 * @typedef {'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive'} ButtonVariant
 * @typedef {'md' | 'lg' | 'icon'} ButtonSize
 */

const VARIANT_CLASSES = {
  primary:
    'bg-[var(--action-primary)] text-[var(--action-primary-contrast)] border-transparent active:bg-[var(--action-primary-hover)] hover:bg-[var(--action-primary-hover)]',
  secondary:
    'bg-[var(--bg-subtle)] text-[var(--text-primary)] border-transparent active:bg-[var(--bg-hover)] hover:bg-[var(--bg-hover)]',
  outline:
    'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-color)] active:bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border-transparent active:bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
  destructive:
    'bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-transparent active:bg-[var(--color-danger)] active:text-white hover:bg-[var(--color-danger)] hover:text-white',
};

/**
 * Every touch button enforces >= 44px touch target height (48px for large/primary CTAs).
 */
const SIZE_CLASSES = {
  md: 'min-h-[44px] px-4 py-2.5 text-sm rounded-xl',
  lg: 'min-h-[48px] px-5 py-3 text-base rounded-xl',
  icon: 'min-h-[44px] min-w-[44px] p-2.5 text-sm rounded-xl',
};

/**
 * Touch-optimized React Button primitive enforcing >= 44x44px hitboxes and tactile feedback.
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
    'inline-flex items-center justify-center gap-2 border font-semibold leading-none',
    'whitespace-nowrap shrink-0 select-none cursor-pointer touch-manipulation',
    'transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97]',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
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
