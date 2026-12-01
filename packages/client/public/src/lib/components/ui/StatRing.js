// @ts-check
import { html } from '../../html.js';

/**
 * Smoothly animated SVG radial progress ring for 3D Liquid Glass tracker cards.
 * @param {{
 *   percent: number;
 *   size?: number;
 *   strokeWidth?: number;
 *   tone?: 'primary' | 'success' | 'warning';
 *   label?: string;
 * }} props
 */
export function StatRing({ percent, size = 48, strokeWidth = 4.5, tone = 'primary', label }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    tone === 'success'
      ? 'var(--color-success)'
      : tone === 'warning'
        ? 'var(--color-warning)'
        : 'var(--color-primary)';

  return html`
    <div className="relative inline-flex items-center justify-center shrink-0" aria-label=${label || `${clamped}%`}>
      <svg width=${size} height=${size} viewBox=${`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx=${size / 2}
          cy=${size / 2}
          r=${radius}
          fill="none"
          stroke="var(--border-hairline)"
          strokeWidth=${strokeWidth}
        />
        <circle
          cx=${size / 2}
          cy=${size / 2}
          r=${radius}
          fill="none"
          stroke=${strokeColor}
          strokeWidth=${strokeWidth}
          strokeLinecap="round"
          strokeDasharray=${circumference}
          strokeDashoffset=${offset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <span className="absolute font-mono text-[11px] font-semibold tabular-nums text-[var(--text-primary)]">
        ${clamped}%
      </span>
    </div>
  `;
}
