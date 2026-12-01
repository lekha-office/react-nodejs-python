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
import { StatRing } from '../lib/components/ui/StatRing.js';

export function HomePage() {
  const cfg = useStore(configCtrl);
  const auth = useStore(authCtrl);
  const notesState = useStore(notesCtrl);
  const pwa = useStore(pwaService);

  const totalNotes = notesState.notes.length;
  const completedCount = notesState.notes.filter((n) => n.completed).length;
  const completionPct = totalNotes > 0 ? Math.round((completedCount / totalNotes) * 100) : 0;
  const syncedCount = Math.max(0, totalNotes - notesState.pendingSyncCount);
  const syncPct =
    totalNotes > 0
      ? Math.round((syncedCount / totalNotes) * 100)
      : notesState.pendingSyncCount > 0
        ? 0
        : 100;

  const recentNotes = notesState.notes.slice(0, 5);

  /** @type {import('../lib/components/ui/DataTable.js').KeyValueRow[]} */
  const runtimeRows = [
    { label: 'Config Source', value: cfg.source, mono: true },
    { label: 'API Base URL', value: cfg.config.apiBaseUrl, mono: true },
    {
      label: 'Offline Sync',
      value: cfg.config.features.offlineSync ? 'Enabled' : 'Disabled',
      tone: cfg.config.features.offlineSync ? 'success' : 'default',
    },
    { label: 'Display Mode', value: pwa.isStandalone ? 'Standalone PWA' : 'Browser' },
    { label: 'Active Session', value: auth.user ? auth.user.email : 'Local Guest' },
  ];

  return html`
    <div className="space-y-6">
      <!-- Touch-First Workspace Hero -->
      <section className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <span>React 19 ESM</span>
            <span aria-hidden="true">·</span>
            <span>Express + SQLite</span>
            <span aria-hidden="true">·</span>
            <span>Offline IndexedDB</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            ${cfg.config.appName}
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed max-w-2xl">
            Touch-first offline workspace powered by zero-build browser ES Modules, IndexedDB sync queueing, and single-origin runtime configuration.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-3">
          <${Button}
            variant="primary"
            size="lg"
            className="w-full lg:w-auto"
            onClick=${() => router.navigate('/notes')}
          >
            <${Icon} name="notes" size=${18} />
            <span>Open Offline Notes</span>
          </${Button}>
          <${Button}
            variant="outline"
            size="lg"
            className="w-full lg:w-auto"
            onClick=${() => router.navigate('/offline-lab')}
          >
            <${Icon} name="lab" size=${18} />
            <span>Open PWA Lab</span>
          </${Button}>
        </div>
      </section>

      <!-- 3D Liquid Glass Metric Cards with Compact Radial Progress Rings -->
      <section
        aria-label="Workspace metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <div className="surface-card glass-interactive stagger-1 p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--text-muted)] truncate">Local Notes</p>
            <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
              ${totalNotes}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums truncate">
              ${completedCount} done
            </p>
          </div>
          <${StatRing} percent=${completionPct} size=${48} tone="primary" label="Notes completed" />
        </div>

        <div className="surface-card glass-interactive stagger-2 p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--text-muted)] truncate">Sync Queue</p>
            <p
              className=${`mt-1 font-display text-2xl font-bold tracking-tight tabular-nums ${
                notesState.pendingSyncCount > 0
                  ? 'text-[var(--color-warning)]'
                  : 'text-[var(--color-success)]'
              }`}
            >
              ${notesState.pendingSyncCount}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)] truncate">
              ${notesState.pendingSyncCount > 0 ? 'Queued' : 'Synced'}
            </p>
          </div>
          <${StatRing}
            percent=${syncPct}
            size=${48}
            tone=${notesState.pendingSyncCount > 0 ? 'warning' : 'success'}
            label="Sync readiness"
          />
        </div>

        <div className="surface-card glass-interactive stagger-3 p-4 flex flex-col justify-between">
          <p className="text-xs font-medium text-[var(--text-muted)]">Service Worker</p>
          <p className="mt-1.5 font-mono text-base font-semibold tracking-tight text-[var(--text-primary)] truncate">
            ${pwa.swStatus}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)] truncate">
            ${pwa.isOnline ? 'Network ready' : 'Cached shell'}
          </p>
        </div>

        <div className="surface-card glass-interactive stagger-4 p-4 flex flex-col justify-between">
          <p className="text-xs font-medium text-[var(--text-muted)]">Runtime Build</p>
          <p className="mt-1.5 font-mono text-base font-semibold tracking-tight tabular-nums text-[var(--text-primary)] truncate">
            v${cfg.config.version}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)] truncate">
            ${cfg.config.appEnv} env
          </p>
        </div>
      </section>

      <!-- Responsive 2-Column Touch Feeds -->
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <${Card} className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <${CardHeader} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <${CardTitle}>Recent Notes</${CardTitle}>
                <${CardDescription}>
                  Tap to toggle completion right from local IndexedDB
                </${CardDescription}>
              </div>
              <${Link}
                href="/notes"
                className="inline-flex items-center gap-1 min-h-[44px] px-2 -mr-2 text-sm font-semibold text-[var(--color-primary)] whitespace-nowrap shrink-0 hover:underline"
              >
                <span>View all</span>
                <${Icon} name="chevron-right" size=${16} />
              </${Link}>
            </${CardHeader}>

            <div className="divide-y divide-[var(--border-subtle)]">
              ${recentNotes.length === 0
                ? html`
                    <div className="px-5 py-10 text-center space-y-3">
                      <p className="text-base font-semibold text-[var(--text-primary)]">
                        No notes stored locally yet
                      </p>
                      <p className="text-sm text-[var(--text-muted)] max-w-xs mx-auto">
                        Create your first offline-capable note to test instant IndexedDB persistence.
                      </p>
                      <div className="pt-2">
                        <${Button}
                          variant="primary"
                          size="lg"
                          onClick=${() => router.navigate('/notes')}
                        >
                          <${Icon} name="plus" size=${18} />
                          <span>Create First Note</span>
                        </${Button}>
                      </div>
                    </div>
                  `
                : recentNotes.map(
                    (note) => html`
                      <div
                        key=${note.id}
                        className="min-h-[64px] px-3 sm:px-4 py-2 flex items-center justify-between gap-2 transition-colors active:bg-[var(--bg-subtle)] hover:bg-[var(--bg-subtle)]/50"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick=${async () => {
                              await notesCtrl.toggleNote(note.id);
                              toastCtrl.info(note.completed ? 'Marked active' : 'Marked completed');
                            }}
                            aria-label=${note.completed ? 'Mark note active' : 'Mark note completed'}
                            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl cursor-pointer shrink-0 active:scale-[0.94] transition-transform"
                          >
                            <span
                              className=${`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-colors ${
                                note.completed
                                  ? 'bg-[var(--action-primary)] border-[var(--action-primary)] text-[var(--action-primary-contrast)]'
                                  : 'border-[var(--border-strong)] bg-transparent'
                              }`}
                            >
                              ${note.completed && html`<${Icon} name="check" size=${14} />`}
                            </span>
                          </button>
                          <div className="min-w-0 flex-1">
                            <p
                              className=${`text-sm font-semibold truncate ${
                                note.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              ${note.title}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
                              <span>${new Date(note.updatedAt).toLocaleDateString()}</span>
                              ${note.pendingSync &&
                              html`
                                <span aria-hidden="true">·</span>
                                <span className="text-[var(--color-warning)] font-semibold">
                                  Pending sync
                                </span>
                              `}
                            </div>
                          </div>
                        </div>

                        <${Link}
                          href="/notes"
                          aria-label=${`Open ${note.title}`}
                          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-[var(--text-muted)] active:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] shrink-0 hover:no-underline"
                        >
                          <${Icon} name="chevron-right" size=${18} />
                        </${Link}>
                      </div>
                    `
                  )}
            </div>
          </div>

          <${CardFooter}>
            <span className="text-xs text-[var(--text-muted)]">
              ${auth.isAuthenticated ? 'Cloud sync enabled' : 'Local IndexedDB mode'}
            </span>
            ${!auth.isAuthenticated &&
            html`
              <${Link}
                href="/login"
                className="inline-flex items-center min-h-[44px] px-2 -mr-2 text-sm font-semibold text-[var(--color-primary)] whitespace-nowrap hover:underline"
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
            <${CardContent} className="py-2">
              <${DataTable} rows=${runtimeRows} ariaLabel="Server runtime configuration" />
            </${CardContent}>
          </div>

          <${CardFooter}>
            <${Button}
              variant="outline"
              size="md"
              onClick=${async () => {
                await configCtrl.load(true);
                toastCtrl.success('Configuration refreshed from server');
              }}
            >
              <${Icon} name="sync" size=${16} />
              <span>Refresh Config</span>
            </${Button}>
            <${Link}
              href="/settings"
              className="inline-flex items-center gap-1 min-h-[44px] px-2 -mr-2 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap hover:no-underline"
            >
              <span>Preferences</span>
              <${Icon} name="chevron-right" size=${16} />
            </${Link}>
          </${CardFooter}>
        </${Card}>
      </section>
    </div>
  `;
}
