import { describe, it, expect, afterEach, vi } from 'vitest';
import { safeJson, safeAuthFetch, extractErrorMessage } from '../public/src/lib/api/safeApi.js';
import { OpfsStorage } from '../public/src/lib/opfs/opfsStorage.js';
import { dataUrlToBlob, downloadService } from '../public/src/lib/services/downloadService.js';
import { ClientTestTracker } from '../public/src/lib/testing/clientTestTracker.js';
import { HistoryRouter } from '../public/src/lib/router.js';

describe('client resilience, router & OPFS utilities', () => {
  const tracker = new ClientTestTracker();

  afterEach(async () => {
    await tracker.cleanup();
    vi.restoreAllMocks();
  });

  it('safeJson handles valid JSON, empty bodies, and HTML error pages without throwing', async () => {
    const okRes = new Response(JSON.stringify({ hello: 'world' }), { status: 200 });
    expect(await safeJson(okRes)).toEqual({ hello: 'world' });

    const emptyRes = new Response(null, { status: 204 });
    expect(await safeJson(emptyRes, { fallback: true })).toEqual({ fallback: true });

    const htmlRes = new Response('<html>502 Bad Gateway</html>', { status: 502 });
    expect(await safeJson(htmlRes, null)).toBeNull();
  });

  it('safeAuthFetch normalizes HTTP and network errors into SafeApiResult', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { count: 42 } }), { status: 200 })
      )
    );
    const ok = await safeAuthFetch<{ count: number }>('/api/example');
    expect(ok).toEqual({ ok: true, status: 200, data: { count: 42 }, error: null });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch'))
    );
    const netErr = await safeAuthFetch('/api/example');
    expect(netErr.ok).toBe(false);
    expect(netErr.status).toBe(0);
    expect(netErr.error).toContain('Network unavailable');

    expect(extractErrorMessage(new DOMException('Aborted', 'AbortError'))).toContain('timed out');
  });

  it('OpfsStorage validates filenames and works with mocked navigator.storage', async () => {
    const store = new Map<string, Uint8Array>();
    const mockRoot = {
      async getFileHandle(name: string, opts?: { create?: boolean }) {
        if (!store.has(name) && !opts?.create) {
          throw new DOMException('Not found', 'NotFoundError');
        }
        return {
          async createWritable() {
            return {
              async write(data: string | Uint8Array) {
                const bytes =
                  typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
                store.set(name, bytes);
              },
              async close() {},
            };
          },
          async getFile() {
            const bytes = store.get(name) ?? new Uint8Array();
            return {
              async arrayBuffer() {
                return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
              },
            };
          },
        };
      },
      async removeEntry(name: string) {
        if (!store.has(name)) {
          throw new DOMException('Not found', 'NotFoundError');
        }
        store.delete(name);
      },
      async *keys() {
        for (const k of store.keys()) yield k;
      },
    };

    vi.stubGlobal('navigator', {
      storage: { getDirectory: async () => mockRoot },
    });

    const opfs = new OpfsStorage();
    expect(opfs.isSupported()).toBe(true);

    await expect(opfs.writeFile('../escape.bin', 'bad')).rejects.toThrow(/Invalid OPFS filename/);

    await opfs.writeFile('sample.txt', 'offline-ready');
    expect(await opfs.exists('sample.txt')).toBe(true);
    expect(await opfs.readText('sample.txt')).toBe('offline-ready');
    expect(await opfs.listFiles()).toEqual(['sample.txt']);
    expect(await opfs.deleteFile('sample.txt')).toBe(true);
    expect(await opfs.readText('sample.txt')).toBeNull();
  });

  it('downloadService decodes data URLs and rejects failed HTTP responses', async () => {
    const plainBlob = dataUrlToBlob('data:text/plain,hello%20world');
    expect(plainBlob.type).toBe('text/plain');
    expect(await plainBlob.text()).toBe('hello world');

    const b64Blob = dataUrlToBlob('data:text/plain;base64,aGVsbG8=');
    expect(await b64Blob.text()).toBe('hello');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('Not Found', { status: 404 })));
    await expect(downloadService.resolveBlob('/missing.bin')).rejects.toThrow(/404/);
  });

  it('HistoryRouter updates pathname snapshot and notifies subscribers', () => {
    const router = new HistoryRouter();
    const seen: string[] = [];
    const unsub = router.subscribe(() => {
      seen.push(router.getSnapshot().pathname);
    });

    expect(router.getSnapshot().pathname).toBe('/');
    router.navigate('/notes');
    expect(router.getSnapshot().pathname).toBe('/notes');
    router.navigate('/offline-lab');
    expect(router.getSnapshot().pathname).toBe('/offline-lab');
    expect(seen).toEqual(['/notes', '/offline-lab']);

    unsub();
    router.navigate('/settings');
    expect(seen).toEqual(['/notes', '/offline-lab']);
  });
});
