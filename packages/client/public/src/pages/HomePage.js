// @ts-check
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { Link, router } from '../lib/router.js';
import { configCtrl } from '../lib/controllers/ConfigCtrl.js';
import { authCtrl } from '../lib/controllers/AuthCtrl.js';
import { notesCtrl } from '../lib/controllers/NotesCtrl.js';
import { toastCtrl } from '../lib/controllers/ToastCtrl.js';
import { pwaService } from '../lib/services/pwa.js';
import { Icon } from '../lib/components/Icon.js';
import { Button } from '../lib/components/ui/Button.js';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../lib/components/ui/Card.js';
import { DataTable } from '../lib/components/ui/DataTable.js';

export function HomePage() {
  const cfg = useStore(configCtrl);
  const auth = useStore(authCtrl);
  const notesState = useStore(notesCtrl);
  const pwa = useStore(pwaService);

  const completedCount = notesState.notes.filter((n) => n.completed).length;
  const recentNotes = notesState.notes.slice(0, 5);

  /** @type {import('../lib/components/ui/DataTable.js').KeyValueRow[]} */
  const runtimeRows = [
    { label: 'Config Source', value: cfg.source, mono: true },
    { label: 'API Base URL', value: cfg.config.apiBaseUrl, mono: true },
    { label: 'Offline Sync', value: cfg.config.features.offlineSync ? 'Enabled' : 'Disabled', tone: cfg.config.features.offlineSync ? 'success' : 'default' },
    { label: 'Registration', value: cfg.config.features.registration ? 'Open' : 'Restricted' },
    { label: 'Display Mode', value: pwa.isStandalone ? 'Standalone PWA' : 'Browser Window' },
    { label: 'Active Session', value: auth.user ? auth.user.email : 'Local Guest' },
  ];

  return html`
    <div className="space-y-8">
      <!-- Executive Workspace Header -->
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <span>React 19 ESM</span>
            <span aria-hidden="true">·</span>
            <span>Express + SQLite</span>
            <span aria-hidden="true">·</span>
            <span>IndexedDB Sync</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
            ${cfg.config.appName}
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
            Offline-first workspace running zero-build native browser ES Modules, single-origin server runtime configuration, JWT + CSRF authentication, and durable local synchronization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <${Button} variant="primary" onClick=${() => router.navigate('/notes')}>
            <${Icon} name="notes" size=${15} />
            <span>Open Offline Notes</span>
          </${Button}>
          <${Button} variant="outline" onClick=${() => router.navigate('/offline-lab')}>
            <${Icon} name="lab" size=${15} />
            <span>Open PWA Lab</span>
          </${Button}>
        </div>
      </section>

      <!-- 4-Column Full-Width KPI Metric Strip -->
      <section
        aria-label="Workspace metrics"
        className="surface-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[var(--border-color)] overflow-hidden"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Local Notes</p>
          <p className="mt-2 font-display text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
            ${notesState.notes.length}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
            ${completedCount} completed
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Sync Queue</p>
          <p
            className=${`mt-2 font-display text-2xl font-bold tracking-tight tabular-nums ${
              notesState.pendingSyncCount > 0 ? 'text-[var(--color-warning)]' : 'text-[var(--color-success)]'
            }`}
          >
            ${notesState.pendingSyncCount}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            ${notesState.pendingSyncCount > 0 ? 'Waiting for sync' : 'All changes synced'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Service Worker</p>
          <p className="mt-2 font-mono text-lg font-semibold tracking-tight text-[var(--text-primary)] truncate">
            ${pwa.swStatus}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            ${pwa.isOnline ? 'Network reachable' : 'Serving cached shell'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Runtime Build</p>
          <p className="mt-2 font-mono text-lg font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
            v${cfg.config.version}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            ${cfg.config.appEnv} environment
          </p>
        </div>
      </section>

      <!-- Balanced 2-Column Workspace Grid -->
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <${Card} className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <${CardHeader} className="flex items-center justify-between gap-4">
              <div>
                <${CardTitle}>Recent Notes</${CardTitle}>
                <${CardDescription}>
                  Interactive preview hydrated directly from local IndexedDB
                </${CardDescription}>
              </div>
              <${Link}
                href="/notes"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline whitespace-nowrap shrink-0"
              >
                <span>View all</span>
                <${Icon} name="arrow-right" size=${13} />
              </${Link}>
            </${CardHeader}>

            <div className="divide-y divide-[var(--border-color)]">
              ${recentNotes.length === 0
                ? html`
                    <div className="px-6 py-12 text-center space-y-3">
                      <p className="text-sm font-medium text-[var(--text-primary)]">No notes stored locally yet</p>
                      <p className="text-xs text-[var(--text-muted)] max-w-xs mx-auto">
                        Create your first offline-capable note to see optimistic updates and sync queueing in action.
                      </p>
                      <div className="pt-1">
                        <${Button} variant="primary" size="sm" onClick=${() => router.navigate('/notes')}>
                          <${Icon} name="plus" size=${14} />
                          <span>Create First Note</span>
                        </${Button}>
                      </div>
                    </div>
                  `
                : recentNotes.map(
                    (note) => html`
                      <div
                        key=${note.id}
                        className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[var(--bg-subtle)]/50 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick=${async () => {
                              await notesCtrl.toggleNote(note.id);
                              toastCtrl.info(note.completed ? 'Marked active' : 'Marked completed');
                            }}
                            aria-label=${note.completed ? 'Mark note active' : 'Mark note completed'}
                            className=${`w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              note.completed
                                ? 'bg-[var(--action-primary)] border-[var(--action-primary)] text-[var(--action-primary-contrast)]'
                                : 'border-[var(--border-strong)] bg-transparent hover:border-[var(--color-primary)]'
                            }`}
                          >
                            ${note.completed && html`<${Icon} name="check" size=${12} />`}
                          </button>
                          <div className="min-w-0">
                            <p
                              className=${`text-sm font-medium truncate ${
                                note.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                              }`}
                            >
                              ${note.title}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] tabular-nums">
                              <span>${new Date(note.updatedAt).toLocaleDateString()}</span>
                              ${note.pendingSync &&
                              html`
                                <span aria-hidden="true">·</span>
                                <span className="text-[var(--color-warning)] font-medium">Pending sync</span>
                              `}
                            </div>
                          </div>
                        </div>

                        <${Link}
                          href="/notes"
                          className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                        >
                          Open
                        </${Link}>
                      </div>
                    `
                  )}
            </div>
          </div>

          <${CardFooter}>
            <span className="text-xs text-[var(--text-muted)]">
              Press <kbd className="kbd-key">⌘</kbd> <kbd className="kbd-key">K</kbd> anytime to open Command Palette
            </span>
            ${!auth.isAuthenticated &&
            html`
              <${Link}
                href="/login"
                className="text-xs font-medium text-[var(--color-primary)] hover:underline whitespace-nowrap"
              >
                Sign in to sync
              </${Link}>
            `}
          </${CardFooter}>
        </${Card}>

        <${Card} className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <${CardHeader}>
              <${CardTitle}>Runtime Configuration</${CardTitle}>
              <${CardDescription}>
                Public allowlisted parameters served by <code>GET /app-config</code>
              </${CardDescription}>
            </${CardHeader}>
            <${CardContent} className="py-3">
              <${DataTable} rows=${runtimeRows} ariaLabel="Server runtime configuration" />
            </${CardContent}>
          </div>

          <${CardFooter}>
            <${Button}
              variant="ghost"
              size="sm"
              onClick=${async () => {
                await configCtrl.load(true);
                toastCtrl.success('Configuration refreshed from server');
              }}
            >
              <${Icon} name="sync" size=${14} />
              <span>Refresh Config</span>
            </${Button}>
            <${Link}
              href="/settings"
              className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap"
            >
              Manage preferences
            </${Link}>
          </${CardFooter}>
        </${Card}>
      </section>
    </div>
  `;
}
