// @ts-check
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { Link } from '../lib/router.js';
import { configCtrl } from '../lib/controllers/ConfigCtrl.js';
import { authCtrl } from '../lib/controllers/AuthCtrl.js';
import { pwaService } from '../lib/services/pwa.js';
import { Icon } from '../lib/components/Icon.js';

export function HomePage() {
  const cfg = useStore(configCtrl);
  const auth = useStore(authCtrl);
  const pwa = useStore(pwaService);

  return html`
    <div className="space-y-10">
      <section className="pt-2 pb-4 border-b border-[var(--border-color)]">
        <p className="text-xs font-medium tracking-wide text-[var(--text-muted)] mb-3">
          Zero-Build React ESM · Express.js · SQLite · IndexedDB
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] max-w-2xl mb-4">
          ${cfg.config.appName}
        </h1>
        <p className="text-base text-[var(--text-muted)] max-w-2xl leading-relaxed mb-6">
          An offline-first monorepo starter running native browser ES Modules with <code>htm</code> tags,
          Express as the single source of truth for runtime configuration, JWT + CSRF authentication,
          and durable IndexedDB synchronization.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <${Link} href="/notes" className="btn btn-primary">
            <${Icon} name="notes" size=${16} />
            <span>Open Offline Notes</span>
          </${Link}>
          <${Link} href="/offline-lab" className="btn">
            <${Icon} name="lab" size=${16} />
            <span>Open PWA Lab</span>
          </${Link}>
          ${!auth.isAuthenticated &&
          html`
            <${Link} href="/login" className="btn">
              <${Icon} name="login" size=${16} />
              <span>Sign In</span>
            </${Link}>
          `}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <article className="surface-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold mb-1">Server Runtime Configuration</h2>
            <p className="text-sm text-[var(--text-muted)] mb-5">
              Sourced from <code>GET /app-config</code> · Origin: <strong className="text-[var(--text-primary)]">${cfg.source}</strong>
            </p>
          </div>
          <dl className="divide-y divide-[var(--border-color)] text-sm">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Environment</dt>
              <dd className="font-mono font-medium tabular-nums">${cfg.config.appEnv}</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Version</dt>
              <dd className="font-mono font-medium tabular-nums">${cfg.config.version}</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Offline Sync</dt>
              <dd className="font-medium">${cfg.config.features.offlineSync ? 'Enabled' : 'Disabled'}</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Registration</dt>
              <dd className="font-medium">${cfg.config.features.registration ? 'Enabled' : 'Disabled'}</dd>
            </div>
          </dl>
        </article>

        <article className="surface-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold mb-1">Browser & PWA Lifecycle</h2>
            <p className="text-sm text-[var(--text-muted)] mb-5">
              Live connectivity, Service Worker status, and active session
            </p>
          </div>
          <dl className="divide-y divide-[var(--border-color)] text-sm">
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Network</dt>
              <dd className=${`font-medium ${pwa.isOnline ? 'text-[var(--color-success)]' : 'text-[var(--color-warning)]'}`}>
                ${pwa.isOnline ? 'Online' : 'Offline'}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Service Worker</dt>
              <dd className="font-mono font-medium">${pwa.swStatus}</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Display Mode</dt>
              <dd className="font-medium">${pwa.isStandalone ? 'Standalone PWA' : 'Browser Tab'}</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Account</dt>
              <dd className="font-medium truncate max-w-[220px]">
                ${auth.user ? auth.user.email : 'Guest (Local-Only)'}
              </dd>
            </div>
          </dl>
        </article>
      </section>
    </div>
  `;
}
