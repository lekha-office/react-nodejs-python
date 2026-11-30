// @ts-check
import { html } from '../../html.js';

/**
 * Single-elevation flat Card surface with 1px hairline border.
 * @param {{ className?: string; children?: unknown; as?: 'div' | 'section' | 'article' }} props
 */
export function Card({ className = '', children, as = 'section' }) {
  const classes = `surface-card ${className}`.trim();
  if (as === 'article') {
    return html`<article className=${classes}>${children}</article>`;
  }
  if (as === 'div') {
    return html`<div className=${classes}>${children}</div>`;
  }
  return html`<section className=${classes}>${children}</section>`;
}

/**
 * @param {{ className?: string; children?: unknown }} props
 */
export function CardHeader({ className = '', children }) {
  return html`
    <div className=${`px-6 py-5 border-b border-[var(--border-color)] ${className}`.trim()}>
      ${children}
    </div>
  `;
}

/**
 * @param {{ className?: string; children?: unknown }} props
 */
export function CardTitle({ className = '', children }) {
  return html`
    <h2 className=${`font-display text-base font-semibold tracking-tight text-[var(--text-primary)] ${className}`.trim()}>
      ${children}
    </h2>
  `;
}

/**
 * @param {{ className?: string; children?: unknown }} props
 */
export function CardDescription({ className = '', children }) {
  return html`
    <p className=${`text-sm text-[var(--text-muted)] mt-1 ${className}`.trim()}>
      ${children}
    </p>
  `;
}

/**
 * @param {{ className?: string; children?: unknown }} props
 */
export function CardContent({ className = '', children }) {
  return html`<div className=${`p-6 ${className}`.trim()}>${children}</div>`;
}

/**
 * @param {{ className?: string; children?: unknown }} props
 */
export function CardFooter({ className = '', children }) {
  return html`
    <div className=${`px-6 py-4 border-t border-[var(--border-color)] flex items-center justify-between gap-3 ${className}`.trim()}>
      ${children}
    </div>
  `;
}
