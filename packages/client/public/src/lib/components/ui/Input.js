// @ts-check
import { html } from '../../html.js';

const BASE_FIELD =
  'w-full rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] focus:border-[var(--color-primary)] disabled:opacity-50 disabled:cursor-not-allowed';

/**
 * @param {{ htmlFor?: string; className?: string; children?: unknown }} props
 */
export function Label({ htmlFor, className = '', children }) {
  return html`
    <label
      htmlFor=${htmlFor}
      className=${`block text-sm font-medium text-[var(--text-primary)] ${className}`.trim()}
    >
      ${children}
    </label>
  `;
}

/**
 * Modern React Input primitive. Defaults to non-autofill security attributes per AGENTS.md
 * (override `autoComplete` on auth routes like `/login`).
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
      className=${`${BASE_FIELD} min-h-[40px] ${className}`.trim()}
    />
  `;
}

/**
 * Modern React Textarea primitive.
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
      className=${`${BASE_FIELD} resize-y min-h-[84px] ${className}`.trim()}
    ></textarea>
  `;
}
