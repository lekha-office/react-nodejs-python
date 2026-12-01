// @ts-check
import { useState } from 'react';
import { html } from '../html.js';
import { useStore } from '../store.js';
import { pwaService } from '../services/pwa.js';
import { Icon } from './Icon.js';
import { Button } from './ui/Button.js';
import { BottomSheet } from './ui/BottomSheet.js';

/**
 * Touch-friendly PWA install trigger handling Chromium `beforeinstallprompt`
 * and iOS Safari Add-to-Home-Screen guidance via a swipeable BottomSheet.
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
        size="md"
        onClick=${() => void pwaService.promptInstall()}
        data-testid="pwa-install-btn"
      >
        <${Icon} name="download" size=${16} />
        <span className="hidden sm:inline">Install App</span>
      </${Button}>
    `;
  }

  if (pwa.isIOS) {
    return html`
      <${Button}
        variant="outline"
        size="md"
        onClick=${() => setShowIOSGuide(true)}
        data-testid="pwa-ios-install-btn"
      >
        <${Icon} name="download" size=${16} />
        <span>Install</span>
      </${Button}>
      <${BottomSheet}
        open=${showIOSGuide}
        onClose=${() => setShowIOSGuide(false)}
        title="Install on iPhone or iPad"
        description="Add this app to your Home Screen for full-screen offline access."
        footer=${html`
          <${Button}
            variant="primary"
            size="lg"
            className="w-full"
            onClick=${() => setShowIOSGuide(false)}
          >
            Done
          </${Button}>
        `}
      >
        <ol className="space-y-3 text-base text-[var(--text-secondary)] list-decimal pl-5">
          <li>
            Tap the <strong className="text-[var(--text-primary)]">Share</strong> button in the Safari toolbar.
          </li>
          <li>
            Scroll down and tap <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.
          </li>
        </ol>
      </${BottomSheet}>
    `;
  }

  return null;
}
