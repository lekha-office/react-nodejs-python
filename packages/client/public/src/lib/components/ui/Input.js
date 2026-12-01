// @ts-check
import { html } from '../../html.js';

/**
 * Touch-first Input, Textarea, and Label primitives.
 * Uses 16px (`text-base`) font size and >= 48px height to prevent iOS Safari zoom-on-focus
 * and ensure comfortable finger tapping.
 */
const BASE_FIELD =
  'w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-4 py-3 text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:border-[var(--color-primary)] focus:bg-[var(--bg-surface)] disabled:opacity-50 disabled:cursor-not-allowed';

/**
 * @param {{ htmlFor?: string; className?: string; children?: unknown }} props
 */
export function Label({ htmlFor, className = '', children }) {
  return html`
    <label
      htmlFor=${htmlFor}
      className=${`block text-sm font-semibold text-[var(--text-primary)] ${className}`.trim()}
    >
      ${children}
    </label>
  `;
}

/**
 * @param {{
 *   id?: string;
 *   type?: string;
 *   value: string;
 *   onChange: (value: string) => void;
 *   placeholder?: string;
 *   maxLength?: number;
 *   required?: boolean;
 *   disabled?: boolean;
 *   autoComplete?: string;
 *   autoFocus?: boolean;
 *   spellCheck?: boolean;
 *   'data-form-type'?: string;
 *   'aria-label'?: string;
 *   className?: string;
 * }} props
 */
export function Input({
  id,
  type = 'text',
  value,
  onChange,
  placeholder,
  maxLength,
  required = false,
  disabled = false,
  autoComplete = 'off',
  autoFocus = false,
  spellCheck = false,
  'data-form-type': dataFormType = 'other',
  'aria-label': ariaLabel,
  className = '',
}) {
  return html`
    <input
      id=${id}
      type=${type}
      value=${value}
      onInput=${(/** @type {InputEvent} */ e) =>
        onChange(/** @type {HTMLInputElement} */ (e.target).value)}
      placeholder=${placeholder}
      maxLength=${maxLength}
      required=${required}
      disabled=${disabled}
      autoComplete=${autoComplete}
      autoFocus=${autoFocus}
      spellCheck=${spellCheck}
      data-form-type=${dataFormType}
      aria-label=${ariaLabel}
      className=${`${BASE_FIELD} min-h-[48px] ${className}`.trim()}
    />
  `;
}

/**
 * @param {{
 *   id?: string;
 *   value: string;
 *   onChange: (value: string) => void;
 *   placeholder?: string;
 *   rows?: number;
 *   maxLength?: number;
 *   required?: boolean;
 *   disabled?: boolean;
 *   autoComplete?: string;
 *   spellCheck?: boolean;
 *   'data-form-type'?: string;
 *   className?: string;
 * }} props
 */
export function Textarea({
  id,
  value,
  onChange,
  placeholder,
  rows = 3,
  maxLength,
  required = false,
  disabled = false,
  autoComplete = 'off',
  spellCheck = false,
  'data-form-type': dataFormType = 'other',
  className = '',
}) {
  return html`
    <textarea
      id=${id}
      rows=${rows}
      value=${value}
      onInput=${(/** @type {InputEvent} */ e) =>
        onChange(/** @type {HTMLTextAreaElement} */ (e.target).value)}
      placeholder=${placeholder}
      maxLength=${maxLength}
      required=${required}
      disabled=${disabled}
      autoComplete=${autoComplete}
      spellCheck=${spellCheck}
      data-form-type=${dataFormType}
      className=${`${BASE_FIELD} resize-y min-h-[96px] ${className}`.trim()}
    ></textarea>
  `;
}
