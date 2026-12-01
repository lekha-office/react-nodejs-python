// @ts-check
import { useEffect, useState } from 'react';
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { configCtrl } from '../lib/controllers/ConfigCtrl.js';
import { toastCtrl } from '../lib/controllers/ToastCtrl.js';
import { pwaService } from '../lib/services/pwa.js';
import { clientDb } from '../lib/db/clientDb.js';
import { opfsStorage } from '../lib/opfs/opfsStorage.js';
import { copyToClipboard } from '../lib/utils/clipboard.js';
import { Icon } from '../lib/components/Icon.js';
import { Button } from '../lib/components/ui/Button.js';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../lib/components/ui/Card.js';
import { SegmentedTabs } from '../lib/components/ui/Tabs.js';
import { DataTable } from '../lib/components/ui/DataTable.js';

export function OfflineLabPage() {
  const cfg = useStore(configCtrl);
  const pwa = useStore(pwaService);

  const [activeTab, setActiveTab] = useState('storage');
  const [cacheNames, setCacheNames] = useState(/** @type {string[]} */ ([]));
  const [idbCounts, setIdbCounts] = useState({ notes: 0, syncQueue: 0, cacheEntries: 0 });
  const [opfsInfo, setOpfsInfo] = useState({ supported: false, fileCount: 0 });
  const [copied, setCopied] = useState(false);
  const [healthJson, setHealthJson] = useState('Checking...');
  const [healthLatencyMs, setHealthLatencyMs] = useState(/** @type {number | null} */ (null));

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
        cacheEntries: await clientDb.cacheEntries.count(),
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
      toastCtrl.success('Diagnostics copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    }
  }

  async function checkHealth() {
    const started = performance.now();
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const data = await res.json();
      setHealthLatencyMs(Math.max(1, Math.round(performance.now() - started)));
      setHealthJson(JSON.stringify(data, null, 2));
    } catch (err) {
      setHealthLatencyMs(null);
      setHealthJson(`Offline or unreachable: ${String(err)}`);
    }
  }

  useEffect(() => {
    void inspectStorage();
    void checkHealth();
  }, []);

  /** @type {import('../lib/components/ui/DataTable.js').KeyValueRow[]} */
  const storageRows = [
    {
      label: 'Service Worker',
      value: pwa.swStatus,
      mono: true,
      tone: pwa.swStatus === 'active' ? 'success' : 'default',
    },
    {
      label: 'Network',
      value: pwa.isOnline ? 'Online' : 'Offline',
      tone: pwa.isOnline ? 'success' : 'warning',
    },
    {
      label: 'CacheStorage Buckets',
      value: cacheNames.length > 0 ? cacheNames.join(', ') : 'None',
      mono: true,
    },
    { label: 'IndexedDB Notes', value: idbCounts.notes, mono: true },
    {
      label: 'Pending Sync Queue',
      value: idbCounts.syncQueue,
      mono: true,
      tone: idbCounts.syncQueue > 0 ? 'warning' : 'success',
    },
    { label: 'Cache Entries', value: idbCounts.cacheEntries, mono: true },
    {
      label: 'OPFS Support',
      value: opfsInfo.supported ? `Supported (${opfsInfo.fileCount} files)` : 'Unavailable',
      mono: true,
    },
  ];

  /** @type {import('../lib/components/ui/DataTable.js').KeyValueRow[]} */
  const configRows = [
    { label: 'Application Name', value: cfg.config.appName },
    { label: 'Environment', value: cfg.config.appEnv, mono: true },
    { label: 'Version', value: cfg.config.version, mono: true },
    { label: 'API Base URL', value: cfg.config.apiBaseUrl, mono: true },
    { label: 'Max Title Length', value: cfg.config.limits.maxNoteTitleLength, mono: true },
    { label: 'Max Body Length', value: cfg.config.limits.maxNoteBodyLength, mono: true },
    { label: 'Sync Batch Limit', value: cfg.config.limits.syncBatchMaxLimit, mono: true },
  ];

  return html`
    <div className="space-y-5">
      <!-- Touch Header -->
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            PWA & Offline Diagnostics Lab
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Inspect Service Worker caches, IndexedDB tables, OPFS support, and live server responses.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 shrink-0">
          <${Button}
            variant="outline"
            size="md"
            className="w-full sm:w-auto"
            onClick=${async () => {
              await inspectStorage();
              await checkHealth();
              toastCtrl.info('Diagnostics refreshed');
            }}
          >
            <${Icon} name="sync" size=${16} />
            <span>Refresh All</span>
          </${Button}>
          <${Button}
            variant="primary"
            size="md"
            className="w-full sm:w-auto"
            onClick=${() => void copyDiagnostics()}
          >
            <${Icon} name=${copied ? 'check' : 'copy'} size=${16} />
            <span>${copied ? 'Copied' : 'Copy JSON'}</span>
          </${Button}>
        </div>
      </div>

      <${SegmentedTabs}
        value=${activeTab}
        onChange=${setActiveTab}
        ariaLabel="Diagnostics panels"
        options=${[
          { value: 'storage', label: 'Storage & Cache' },
          { value: 'health', label: 'Health Probe' },
          { value: 'config', label: 'Runtime Config' },
        ]}
      />

      ${activeTab === 'storage' &&
      html`
        <${Card}>
          <${CardHeader} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <${CardTitle}>Service Worker & Local Storage</${CardTitle}>
              <${CardDescription}>
                Live telemetry from CacheStorage, Dexie IndexedDB, and OPFS
              </${CardDescription}>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <${Button}
                variant="outline"
                size="md"
                disabled=${pwa.checkingUpdate}
                onClick=${async () => {
                  const res = await pwaService.checkForUpdate(true);
                  if (res === 'update_available') {
                    toastCtrl.success('Update available', 'Tap Refresh Now in the top banner to apply.');
                  } else if (res === 'up_to_date') {
                    toastCtrl.info('App is up to date');
                  } else {
                    toastCtrl.warning('Unable to check for updates while offline');
                  }
                }}
              >
                <${Icon} name="download" size=${16} />
                <span>${pwa.checkingUpdate ? 'Checking...' : 'Check Updates'}</span>
              </${Button}>
              <${Button} variant="outline" size="md" onClick=${() => void inspectStorage()}>
                <${Icon} name="sync" size=${16} />
                <span>Refresh Stats</span>
              </${Button}>
            </div>
          </${CardHeader}>
          <${CardContent} className="py-2">
            <div data-message-type="diagnostic">
              <${DataTable} rows=${storageRows} ariaLabel="Storage and service worker telemetry" />
            </div>
          </${CardContent}>
        </${Card}>
      `}

      ${activeTab === 'health' &&
      html`
        <${Card}>
          <${CardHeader} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <${CardTitle}>Server Health Probe</${CardTitle}>
              <${CardDescription}>
                Direct no-store probe to <code>GET /api/health</code>
                ${healthLatencyMs !== null ? ` · Last response in ${healthLatencyMs} ms` : ''}
              </${CardDescription}>
            </div>
            <${Button} variant="outline" size="md" onClick=${() => void checkHealth()}>
              <${Icon} name="activity" size=${16} />
              <span>Ping /api/health</span>
            </${Button}>
          </${CardHeader}>
          <${CardContent}>
            <pre
              data-message-type="diagnostic"
              data-testid="health-diagnostic-output"
              className="glass-track p-4 rounded-2xl font-mono text-xs text-[var(--text-primary)] overflow-x-auto tabular-nums leading-relaxed"
            >${healthJson}</pre>
          </${CardContent}>
        </${Card}>
      `}

      ${activeTab === 'config' &&
      html`
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <${Card} className="lg:col-span-6">
            <${CardHeader}>
              <${CardTitle}>Allowlisted Parameters</${CardTitle}>
              <${CardDescription}>Loaded from <code>GET /app-config</code> (${cfg.source})</${CardDescription}>
            </${CardHeader}>
            <${CardContent} className="py-2">
              <div data-message-type="diagnostic">
                <${DataTable} rows=${configRows} ariaLabel="Allowlisted public config" />
              </div>
            </${CardContent}>
          </${Card}>

          <${Card} className="lg:col-span-6 flex flex-col">
            <${CardHeader} className="flex items-center justify-between gap-3">
              <div>
                <${CardTitle}>Raw Payload</${CardTitle}>
                <${CardDescription}>Zero server secrets exposed</${CardDescription}>
              </div>
              <${Button}
                variant="outline"
                size="md"
                onClick=${async () => {
                  await configCtrl.load(true);
                  toastCtrl.success('Config reloaded from server');
                }}
              >
                Reload
              </${Button}>
            </${CardHeader}>
            <${CardContent} className="flex-1">
              <pre
                data-message-type="diagnostic"
                className="glass-track p-4 rounded-2xl font-mono text-xs text-[var(--text-primary)] overflow-x-auto tabular-nums leading-relaxed"
              >${JSON.stringify(cfg.config, null, 2)}</pre>
            </${CardContent}>
          </${Card}>
        </div>
      `}
    </div>
  `;
}
