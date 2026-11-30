// @ts-check
import { useState } from 'react';
import { html } from '../html.js';
import { useStore } from '../store.js';
import { pwaService } from '../services/pwa.js';
import { Icon } from './Icon.js';

/**
 * In-app PWA install trigger handling Chromium `beforeinstallprompt`
 * and iOS Safari manual Add-to-Home-Screen instructions.
 */
export function PWAInstallButton() {
  const pwa = useStore(pwaService);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (pwa.isStandalone) {
    return null;
  }

  if (pwa.installAvailable) {
    return html`
      <button
        type="button"
        className="btn"
        onClick=${() => void pwaService.promptInstall()}
        data-testid="pwa-install-btn"
      >
        <${Icon} name="download" size=${15} />
        <span>Install App</span>
      </button>
    `;
  }

  if (pwa.isIOS) {
    return html`
      <button
        type="button"
        className="btn"
        onClick=${() => setShowIOSGuide(true)}
        data-testid="pwa-ios-install-btn"
      >
        <${Icon} name="download" size=${15} />
        <span>Install</span>
      </button>
      ${showIOSGuide &&
      html`
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="surface-card w-full max-w-sm p-6">
            <h2 id="ios-install-title" className="text-lg font-semibold mb-2">
              Install on iPhone or iPad
            </h2>
            <ol className="space-y-2 text-sm text-[var(--text-muted)] list-decimal pl-5 mb-5">
              <li>Tap the <strong>Share</strong> button in the Safari toolbar.</li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
            </ol>
            <button
              type="button"
              className="btn btn-primary w-full"
              onClick=${() => setShowIOSGuide(false)}
            >
              Close
            </button>
          </div>
        </div>
      `}
    `;
  }

  return null;
}
