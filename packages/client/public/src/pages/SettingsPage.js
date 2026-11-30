// @ts-check
import { useState } from 'react';
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { themeCtrl } from '../lib/controllers/ThemeCtrl.js';
import { authCtrl } from '../lib/controllers/AuthCtrl.js';
import { configCtrl } from '../lib/controllers/ConfigCtrl.js';
import { clientDb } from '../lib/db/clientDb.js';
import { downloadService } from '../lib/services/downloadService.js';

export function SettingsPage() {
  const theme = useStore(themeCtrl);
  const auth = useStore(authCtrl);
  const cfg = useStore(configCtrl);
  const [cleared, setCleared] = useState(false);

  async function exportNotes() {
    const notes = await clientDb.notes.toArray();
    const blob = new Blob([JSON.stringify(notes, null, 2)], { type: 'application/json' });
    await downloadService.download(blob, 'offline-notes-backup.json');
  }

  async function clearLocalData() {
    await clientDb.notes.clear();
    await clientDb.syncQueue.clear();
    await clientDb.cacheEntries.clear();
    setCleared(true);
  }

  return html`
    <div className="space-y-6">
      <div className="pb-4 border-b border-[var(--border-color)]">
        <h1 className="font-display text-2xl font-bold tracking-tight">Settings</h1>
      </div>

      <section className="surface-card p-5 space-y-3">
        <h2 className="font-display text-base font-semibold">Appearance</h2>
        <p className="text-sm text-[var(--text-muted)]">
          Theme tokens synchronize semantic CSS variables in <code>app.css</code> with Tailwind dark mode.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className=${`btn ${theme === 'light' ? 'btn-primary' : ''}`}
            onClick=${() => themeCtrl.setTheme('light')}
            data-testid="theme-light-btn"
          >
            Light Mode
          </button>
          <button
            type="button"
            className=${`btn ${theme === 'dark' ? 'btn-primary' : ''}`}
            onClick=${() => themeCtrl.setTheme('dark')}
            data-testid="theme-dark-btn"
          >
            Dark Mode
          </button>
        </div>
      </section>

      <section className="surface-card p-5 space-y-3">
        <h2 className="font-display text-base font-semibold">Local Offline Storage</h2>
        <p className="text-sm text-[var(--text-muted)]">
          Export IndexedDB notes as JSON or clear local device stores.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn" onClick=${() => void exportNotes()}>
            Export Notes (JSON)
          </button>
          <button type="button" className="btn btn-danger" onClick=${() => void clearLocalData()}>
            Clear Local IndexedDB Data
          </button>
        </div>
        ${cleared &&
        html`<p className="text-sm font-medium text-[var(--color-success)]">Local IndexedDB stores cleared.</p>`}
      </section>

      <section className="surface-card p-5 space-y-2">
        <h2 className="font-display text-base font-semibold">Session & Server Info</h2>
        <p className="text-sm text-[var(--text-muted)]">
          Signed in as: <strong className="text-[var(--text-primary)]">
            ${auth.user ? `${auth.user.displayName} (${auth.user.email})` : 'Guest'}
          </strong>
        </p>
        <p className="text-sm text-[var(--text-muted)] tabular-nums">
          App Version: <strong className="text-[var(--text-primary)]">${cfg.config.version}</strong> · ${cfg.config.appEnv}
        </p>
      </section>
    </div>
  `;
}
