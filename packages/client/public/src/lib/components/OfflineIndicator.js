// @ts-check
import { html } from '../html.js';
import { useStore } from '../store.js';
import { pwaService } from '../services/pwa.js';
import { Icon } from './Icon.js';

/**
 * Non-intrusive connectivity bar displayed when the browser is offline.
 */
export function OfflineIndicator() {
  const pwa = useStore(pwaService);

  if (pwa.isOnline) return null;

  return html`
    <div
      className="selectable-text border-b border-[var(--border-hairline)] bg-[var(--color-warning-soft)] backdrop-blur-md text-[var(--color-warning)] px-4 sm:px-6 py-2 text-xs font-medium"
      role="status"
      data-message-type="warning"
      data-testid="offline-banner"
    >
      <div className="max-w-6xl mx-auto flex items-center gap-2">
        <${Icon} name="wifi-off" size=${14} className="shrink-0" />
        <span>Offline mode active — local IndexedDB storage and cached assets are serving your workspace.</span>
      </div>
    </div>
  `;
}
