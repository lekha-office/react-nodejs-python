// @ts-check
import { html } from '../../html.js';

/**
 * @typedef {'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive'} ButtonVariant
 * @typedef {'md' | 'lg' | 'icon'} ButtonSize
 */

const VARIANT_CLASSES = {
  primary: 'glass-btn-primary hover:brightness-105 active:brightness-95',
  secondary: 'glass-btn-secondary hover:bg-[var(--bg-hover)]',
  outline: 'glass-btn-outline hover:bg-[var(--bg-surface)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border-transparent active:bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
  destructive:
    'glass-btn-destructive active:bg-[var(--color-danger)] active:text-white hover:bg-[var(--color-danger)] hover:text-white',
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
 * Sculpted 3D Liquid Glass Button primitive enforcing >= 44x44px hitboxes and spring tap feedback.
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
    'transition-[transform,background-color,border-color,color,box-shadow,filter] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
    'hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.96]',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:active:scale-100',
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
