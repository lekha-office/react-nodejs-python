// @ts-check
import { html } from '../../html.js';

/**
 * @typedef {'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive'} ButtonVariant
 * @typedef {'sm' | 'md' | 'lg' | 'icon'} ButtonSize
 */

const VARIANT_CLASSES = {
  primary:
    'bg-[var(--action-primary)] text-[var(--action-primary-contrast)] border-transparent hover:bg-[var(--action-primary-hover)]',
  secondary:
    'bg-[var(--bg-subtle)] text-[var(--text-primary)] border-transparent hover:bg-[var(--bg-hover)]',
  outline:
    'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-color)] hover:bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
  destructive:
    'bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-transparent hover:bg-[var(--color-danger)] hover:text-white',
};

const SIZE_CLASSES = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs',
  md: 'min-h-[40px] px-4 py-2 text-sm',
  lg: 'min-h-[44px] px-5 py-2.5 text-sm',
  icon: 'min-h-[40px] min-w-[40px] p-2 text-sm',
};

/**
 * Composable modern React Button primitive (shadcn/Radix convention).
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
    'inline-flex items-center justify-center gap-2 rounded-md border font-medium leading-none',
    'whitespace-nowrap shrink-0 select-none cursor-pointer',
    'transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98]',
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
