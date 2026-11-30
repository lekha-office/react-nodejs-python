// @ts-check
/**
 * Origin Private File System (OPFS) helper with Web Locks multi-tab coordination.
 */

const OPFS_LOCK_PREFIX = 'bp_opfs_lock:';

/**
 * @param {string} name
 * @returns {string}
 */
function sanitizeFileName(name) {
  const trimmed = name.trim();
  if (!trimmed || trimmed.includes('/') || trimmed.includes('\\') || trimmed === '.' || trimmed === '..') {
    throw new Error(`Invalid OPFS filename: "${name}"`);
  }
  return trimmed;
}

/**
 * @template T
 * @param {string} name
 * @param {'shared' | 'exclusive'} mode
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
async function withOpfsLock(name, mode, fn) {
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request(`${OPFS_LOCK_PREFIX}${name}`, { mode }, fn);
  }
  return fn();
}

export class OpfsStorage {
  /** @returns {boolean} */
  isSupported() {
    return typeof navigator !== 'undefined' && typeof navigator.storage?.getDirectory === 'function';
  }

  /** @private @returns {Promise<FileSystemDirectoryHandle>} */
  async getRoot() {
    if (!this.isSupported()) {
      throw new Error('Origin Private File System (OPFS) is not supported in this environment.');
    }
    return navigator.storage.getDirectory();
  }

  /**
   * @param {string} name
   * @param {Blob | BufferSource | string} data
   */
  async writeFile(name, data) {
    const safeName = sanitizeFileName(name);
    await withOpfsLock(safeName, 'exclusive', async () => {
      const root = await this.getRoot();
      const handle = await root.getFileHandle(safeName, { create: true });
      const writable = await handle.createWritable();
      try {
        await writable.write(data);
      } finally {
        await writable.close();
      }
    });
  }

  /**
   * @param {string} name
   * @returns {Promise<Uint8Array | null>}
   */
  async readFile(name) {
    const safeName = sanitizeFileName(name);
    return withOpfsLock(safeName, 'shared', async () => {
      const root = await this.getRoot();
      try {
        const handle = await root.getFileHandle(safeName, { create: false });
        const file = await handle.getFile();
        const buf = await file.arrayBuffer();
        return new Uint8Array(buf);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'NotFoundError') {
          return null;
        }
        throw err;
      }
    });
  }

  /**
   * @param {string} name
   * @returns {Promise<string | null>}
   */
  async readText(name) {
    const bytes = await this.readFile(name);
    if (!bytes) return null;
    return new TextDecoder().decode(bytes);
  }

  /**
   * @param {string} name
   * @returns {Promise<boolean>}
   */
  async exists(name) {
    const safeName = sanitizeFileName(name);
    const root = await this.getRoot();
    try {
      await root.getFileHandle(safeName, { create: false });
      return true;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'NotFoundError') {
        return false;
      }
      throw err;
    }
  }

  /**
   * @param {string} name
   * @returns {Promise<boolean>}
   */
  async deleteFile(name) {
    const safeName = sanitizeFileName(name);
    return withOpfsLock(safeName, 'exclusive', async () => {
      const root = await this.getRoot();
      try {
        await root.removeEntry(safeName);
        return true;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'NotFoundError') {
          return false;
        }
        throw err;
      }
    });
  }

  /** @returns {Promise<string[]>} */
  async listFiles() {
    const root = await this.getRoot();
    /** @type {string[]} */
    const names = [];
    const entries = /** @type {{ keys?: () => AsyncIterable<string> }} */ (/** @type {unknown} */ (root)).keys;
    if (typeof entries === 'function') {
      for await (const key of entries.call(root)) {
        names.push(key);
      }
    }
    return names.sort();
  }
}

export const opfsStorage = new OpfsStorage();
