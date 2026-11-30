// @ts-check
import { useEffect, useState } from 'react';
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { configCtrl } from '../lib/controllers/ConfigCtrl.js';
import { pwaService } from '../lib/services/pwa.js';
import { clientDb } from '../lib/db/clientDb.js';
import { opfsStorage } from '../lib/opfs/opfsStorage.js';
import { copyToClipboard } from '../lib/utils/clipboard.js';

export function OfflineLabPage() {
  const cfg = useStore(configCtrl);
  const pwa = useStore(pwaService);

  const [cacheNames, setCacheNames] = useState(/** @type {string[]} */ ([]));
  const [idbCounts, setIdbCounts] = useState({ notes: 0, syncQueue: 0 });
  const [opfsInfo, setOpfsInfo] = useState({ supported: false, fileCount: 0 });
  const [copied, setCopied] = useState(false);
  const [healthJson, setHealthJson] = useState('Checking...');

  async function inspectStorage() {
    if (typeof caches !== 'undefined') {
      try {
        setCacheNames(await caches.keys());
      } catch {
        // Ignore
      }
    }
    try {
      setIdbCounts({
        notes: await clientDb.notes.count(),
        syncQueue: await clientDb.syncQueue.count(),
      });
    } catch {
      // Ignore
    }
    try {
      const supported = opfsStorage.isSupported();
      const files = supported ? await opfsStorage.listFiles() : [];
      setOpfsInfo({ supported, fileCount: files.length });
    } catch {
      setOpfsInfo({ supported: opfsStorage.isSupported(), fileCount: 0 });
    }
  }

  async function copyDiagnostics() {
    const payload = JSON.stringify(
      {
        swStatus: pwa.swStatus,
        caches: cacheNames,
        indexedDb: idbCounts,
        opfs: opfsInfo,
        config: cfg.config,
      },
      null,
      2
    );
    const ok = await copyToClipboard(payload);
    setCopied(ok);
    if (ok) {
      setTimeout(() => setCopied(false), 2000);
    }
  }

  async function checkHealth() {
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const data = await res.json();
      setHealthJson(JSON.stringify(data, null, 2));
    } catch (err) {
      setHealthJson(`Offline or unreachable: ${String(err)}`);
    }
  }

  useEffect(() => {
    void inspectStorage();
    void checkHealth();
  }, []);

  return html`
    <div className="space-y-6">
      <div className="pb-4 border-b border-[var(--border-color)]">
        <h1 className="font-display text-2xl font-bold tracking-tight mb-1">
          PWA & Offline Diagnostics Lab
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Inspect Service Worker caches, IndexedDB state, OPFS storage, and live server health.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <section className="surface-card p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold mb-4">Service Worker & Storage</h2>
            <dl className="divide-y divide-[var(--border-color)] text-sm">
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-[var(--text-muted)]">SW Status</dt>
                <dd className="font-mono font-medium">${pwa.swStatus}</dd>
              </div>
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-[var(--text-muted)]">Caches (${cacheNames.length})</dt>
                <dd className="font-mono text-xs text-right break-all">${cacheNames.join(', ') || 'None'}</dd>
              </div>
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-[var(--text-muted)]">IndexedDB Notes</dt>
                <dd className="font-mono font-medium tabular-nums">${idbCounts.notes}</dd>
              </div>
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-[var(--text-muted)]">Pending Sync Queue</dt>
                <dd className="font-mono font-medium tabular-nums">${idbCounts.syncQueue}</dd>
              </div>
              <div className="py-2 flex justify-between gap-3">
                <dt className="text-[var(--text-muted)]">OPFS Storage</dt>
                <dd className="font-mono font-medium tabular-nums">
                  ${opfsInfo.supported ? `Supported (${opfsInfo.fileCount} files)` : 'Unsupported'}
                </dd>
              </div>
            </dl>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick=${() => void inspectStorage()}>
              Refresh Storage Stats
            </button>
            <button type="button" className="btn" onClick=${() => void copyDiagnostics()}>
              ${copied ? 'Copied' : 'Copy Diagnostics'}
            </button>
          </div>
        </section>

        <section className="surface-card p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold mb-3">
              Server Health Probe (<code>/api/health</code>)
            </h2>
            <pre className="p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono text-xs overflow-x-auto tabular-nums">${healthJson}</pre>
          </div>
          <div>
            <button type="button" className="btn" onClick=${() => void checkHealth()}>
              Ping /api/health
            </button>
          </div>
        </section>

        <section className="surface-card p-5 md:col-span-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold">
              Public Server Config (<code>/app-config</code>)
            </h2>
            <button type="button" className="btn" onClick=${() => void configCtrl.load(true)}>
              Reload from Server
            </button>
          </div>
          <pre className="p-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] font-mono text-xs overflow-x-auto tabular-nums">${JSON.stringify(cfg.config, null, 2)}</pre>
        </section>
      </div>
    </div>
  `;
}
