// @ts-check
import { html } from '../../html.js';

/**
 * Touch-friendly single-elevation Card surface with 16px rounded geometry.
 * @param {{ className?: string; children?: unknown; as?: 'div' | 'section' | 'article' }} props
 */
export function Card({ className = '', children, as = 'section' }) {
  const classes = `surface-card overflow-hidden ${className}`.trim();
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
    <div className=${`px-5 py-4 border-b border-[var(--border-color)] ${className}`.trim()}>
      ${children}
    </div>
  `;
}

/**
 * @param {{ className?: string; children?: unknown }} props
 */
export function CardTitle({ className = '', children }) {
  return html`
    <h2 className=${`font-display text-base font-bold tracking-tight text-[var(--text-primary)] ${className}`.trim()}>
      ${children}
    </h2>
  `;
}

/**
 * @param {{ className?: string; children?: unknown }} props
 */
export function CardDescription({ className = '', children }) {
  return html`
    <p className=${`text-sm text-[var(--text-muted)] mt-0.5 ${className}`.trim()}>
      ${children}
    </p>
  `;
}

/**
 * @param {{ className?: string; children?: unknown }} props
 */
export function CardContent({ className = '', children }) {
  return html`<div className=${`p-5 ${className}`.trim()}>${children}</div>`;
}

/**
 * @param {{ className?: string; children?: unknown }} props
 */
export function CardFooter({ className = '', children }) {
  return html`
    <div className=${`px-5 py-3.5 border-t border-[var(--border-color)] flex items-center justify-between gap-3 ${className}`.trim()}>
      ${children}
    </div>
  `;
}
