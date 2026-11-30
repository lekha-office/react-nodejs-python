// @ts-check
import { html } from '../../html.js';

/**
 * Subtle animated Skeleton loading placeholder matching real row geometry.
 * @param {{ className?: string }} props
 */
export function Skeleton({ className = 'h-4 w-full' }) {
  return html`
    <div
      aria-hidden="true"
      className=${`rounded-md bg-[var(--bg-hover)] animate-skeleton ${className}`.trim()}
    ></div>
  `;
}
