// @ts-check
import { useState } from 'react';
import { html } from '../html.js';
import { useStore } from '../store.js';
import { pwaService } from '../services/pwa.js';
import { Icon } from './Icon.js';
import { Button } from './ui/Button.js';
import { Dialog } from './ui/Dialog.js';

/**
 * In-app PWA install trigger handling Chromium `beforeinstallprompt`
 * and iOS Safari manual Add-to-Home-Screen instructions via Dialog primitive.
 */
export function PWAInstallButton() {
  const pwa = useStore(pwaService);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (pwa.isStandalone) {
    return null;
  }

  if (pwa.installAvailable) {
    return html`
      <${Button}
        variant="outline"
        size="sm"
        onClick=${() => void pwaService.promptInstall()}
        data-testid="pwa-install-btn"
      >
        <${Icon} name="download" size=${14} />
        <span>Install App</span>
      </${Button}>
    `;
  }

  if (pwa.isIOS) {
    return html`
      <${Button}
        variant="outline"
        size="sm"
        onClick=${() => setShowIOSGuide(true)}
        data-testid="pwa-ios-install-btn"
      >
        <${Icon} name="download" size=${14} />
        <span>Install</span>
      </${Button}>
      <${Dialog}
        open=${showIOSGuide}
        onClose=${() => setShowIOSGuide(false)}
        title="Install on iPhone or iPad"
        description="Add this app to your Home Screen for full offline access."
      >
        <ol className="space-y-2.5 text-sm text-[var(--text-secondary)] list-decimal pl-5 mb-6">
          <li>Tap the <strong className="text-[var(--text-primary)]">Share</strong> button in the Safari toolbar.</li>
          <li>Scroll down and tap <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.</li>
        </ol>
        <${Button} variant="primary" className="w-full" onClick=${() => setShowIOSGuide(false)}>
          Done
        </${Button}>
      </${Dialog}>
    `;
  }

  return null;
}
