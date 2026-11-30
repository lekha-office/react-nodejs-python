// @ts-check
import { useState } from 'react';
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { router } from '../lib/router.js';
import { themeCtrl } from '../lib/controllers/ThemeCtrl.js';
import { authCtrl } from '../lib/controllers/AuthCtrl.js';
import { configCtrl } from '../lib/controllers/ConfigCtrl.js';
import { notesCtrl } from '../lib/controllers/NotesCtrl.js';
import { toastCtrl } from '../lib/controllers/ToastCtrl.js';
import { clientDb } from '../lib/db/clientDb.js';
import { downloadService } from '../lib/services/downloadService.js';
import { Icon } from '../lib/components/Icon.js';
import { Button } from '../lib/components/ui/Button.js';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../lib/components/ui/Card.js';
import { Switch } from '../lib/components/ui/Switch.js';
import { Dialog } from '../lib/components/ui/Dialog.js';
import { DataTable } from '../lib/components/ui/DataTable.js';

export function SettingsPage() {
  const theme = useStore(themeCtrl);
  const auth = useStore(authCtrl);
  const cfg = useStore(configCtrl);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [cleared, setCleared] = useState(false);

  async function exportNotes() {
    const notes = await clientDb.notes.toArray();
    const blob = new Blob([JSON.stringify(notes, null, 2)], { type: 'application/json' });
    await downloadService.download(blob, 'offline-notes-backup.json');
    toastCtrl.success('Backup exported', `${notes.length} note(s) written to JSON.`);
  }

  async function confirmClearLocalData() {
    await clientDb.notes.clear();
    await clientDb.syncQueue.clear();
    await clientDb.cacheEntries.clear();
    await notesCtrl.loadNotes();
    setCleared(true);
    setConfirmClearOpen(false);
    toastCtrl.warning('Local IndexedDB cleared');
  }

  /** @type {import('../lib/components/ui/DataTable.js').KeyValueRow[]} */
  const sessionRows = [
    {
      label: 'Signed In Account',
      value: auth.user ? `${auth.user.displayName} (${auth.user.email})` : 'Local Guest',
    },
    { label: 'Role', value: auth.user ? auth.user.role : 'guest', mono: true },
    { label: 'Application Version', value: `v${cfg.config.version}`, mono: true },
    { label: 'Environment', value: cfg.config.appEnv, mono: true },
  ];

  return html`
    <div className="space-y-6 max-w-4xl">
      <div className="pb-5 border-b border-[var(--border-color)]">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Configure visual theme preferences, manage local IndexedDB storage, and inspect your active session.
        </p>
      </div>

      <!-- Appearance Section with Interactive Visual Theme Previews & Switch -->
      <${Card}>
        <${CardHeader} className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <${CardTitle}>Appearance</${CardTitle}>
            <${CardDescription}>
              Synchronizes semantic CSS custom properties with Tailwind dark mode utilities.
            </${CardDescription}>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-[var(--text-muted)]">Dark Mode</span>
            <${Switch}
              checked=${theme === 'dark'}
              onCheckedChange=${(/** @type {boolean} */ checked) => {
                themeCtrl.setTheme(checked ? 'dark' : 'light');
                toastCtrl.info(checked ? 'Dark mode enabled' : 'Light mode enabled');
              }}
              ariaLabel="Toggle dark mode"
              data-testid="theme-switch"
            />
          </div>
        </${CardHeader}>

        <${CardContent}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick=${() => {
                themeCtrl.setTheme('light');
                toastCtrl.info('Light mode enabled');
              }}
              data-testid="theme-light-btn"
              className=${`text-left rounded-lg border p-4 cursor-pointer transition-colors ${
                theme === 'light'
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/50'
                  : 'border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <!-- Mini Light UI Schematic -->
              <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3 mb-3 space-y-2" aria-hidden="true">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-2 rounded bg-zinc-900"></div>
                  <div className="w-12 h-2 rounded bg-zinc-300"></div>
                </div>
                <div className="rounded border border-zinc-200 bg-white p-2 space-y-1.5">
                  <div className="w-2/3 h-2 rounded bg-zinc-800"></div>
                  <div className="w-full h-1.5 rounded bg-zinc-200"></div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <${Icon} name="sun" size=${15} />
                  <span>Light Mode</span>
                </span>
                ${theme === 'light' &&
                html`<span className="text-xs font-medium text-[var(--color-primary)]">Active</span>`}
              </div>
            </button>

            <button
              type="button"
              onClick=${() => {
                themeCtrl.setTheme('dark');
                toastCtrl.info('Dark mode enabled');
              }}
              data-testid="theme-dark-btn"
              className=${`text-left rounded-lg border p-4 cursor-pointer transition-colors ${
                theme === 'dark'
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/50'
                  : 'border-[var(--border-color)] bg-[var(--bg-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <!-- Mini Dark UI Schematic -->
              <div className="rounded-md border border-zinc-800 bg-zinc-950 p-3 mb-3 space-y-2" aria-hidden="true">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-2 rounded bg-zinc-100"></div>
                  <div className="w-12 h-2 rounded bg-zinc-700"></div>
                </div>
                <div className="rounded border border-zinc-800 bg-zinc-900 p-2 space-y-1.5">
                  <div className="w-2/3 h-2 rounded bg-zinc-200"></div>
                  <div className="w-full h-1.5 rounded bg-zinc-700"></div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <${Icon} name="moon" size=${15} />
                  <span>Dark Mode</span>
                </span>
                ${theme === 'dark' &&
                html`<span className="text-xs font-medium text-[var(--color-primary)]">Active</span>`}
              </div>
            </button>
          </div>
        </${CardContent}>
      </${Card}>

      <!-- Offline Storage Management -->
      <${Card}>
        <${CardHeader}>
          <${CardTitle}>Local Offline Storage</${CardTitle}>
          <${CardDescription}>
            Export your IndexedDB notes as a portable JSON backup or clear local browser stores.
          </${CardDescription}>
        </${CardHeader}>
        <${CardContent} className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <${Button} variant="outline" onClick=${() => void exportNotes()}>
              <${Icon} name="download" size=${15} />
              <span>Export Notes (JSON)</span>
            </${Button}>
            <${Button} variant="destructive" onClick=${() => setConfirmClearOpen(true)}>
              <${Icon} name="trash" size=${15} />
              <span>Clear Local IndexedDB Data</span>
            </${Button}>
          </div>
          ${cleared &&
          html`<p className="text-xs font-medium text-[var(--color-success)]">Local IndexedDB stores cleared.</p>`}
        </${CardContent}>
      </${Card}>

      <!-- Session & Runtime Info -->
      <${Card}>
        <${CardHeader} className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <${CardTitle}>Session & Runtime</${CardTitle}>
            <${CardDescription}>Current account identity and server release metadata</${CardDescription}>
          </div>
          ${auth.isAuthenticated
            ? html`
                <${Button}
                  variant="outline"
                  size="sm"
                  onClick=${async () => {
                    await authCtrl.logout();
                    toastCtrl.info('Signed out');
                  }}
                >
                  <${Icon} name="logout" size=${14} />
                  <span>Sign Out</span>
                </${Button}>
              `
            : html`
                <${Button} variant="primary" size="sm" onClick=${() => router.navigate('/login')}>
                  <${Icon} name="login" size=${14} />
                  <span>Sign In</span>
                </${Button}>
              `}
        </${CardHeader}>
        <${CardContent} className="py-3">
          <${DataTable} rows=${sessionRows} ariaLabel="Session and runtime details" />
        </${CardContent}>
      </${Card}>

      <!-- Confirmation Dialog for Destructive Local Wipe -->
      <${Dialog}
        open=${confirmClearOpen}
        onClose=${() => setConfirmClearOpen(false)}
        title="Clear local IndexedDB data?"
        description="This permanently removes locally cached notes and any unsynced mutations from this browser."
      >
        <div className="flex items-center justify-end gap-2">
          <${Button} variant="outline" onClick=${() => setConfirmClearOpen(false)}>
            Cancel
          </${Button}>
          <${Button} variant="destructive" onClick=${() => void confirmClearLocalData()}>
            Clear Data
          </${Button}>
        </div>
      </${Dialog}>
    </div>
  `;
}
