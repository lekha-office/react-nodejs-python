// @ts-check
import Dexie from 'dexie';

/**
 * @template [T=unknown]
 * @typedef {{ key: string; data: T; updatedAt: number }} OfflineCacheEntry
 */

export class AppClientDatabase extends Dexie {
  /** @type {import('dexie').Table<import('@boilerplate/shared-lib').NoteItem, string>} */
  notes;
  /** @type {import('dexie').Table<import('@boilerplate/shared-lib').SyncMutation, number>} */
  syncQueue;
  /** @type {import('dexie').Table<OfflineCacheEntry, string>} */
  cacheEntries;

  constructor() {
    super('ReactPwaBoilerplateDB');
    this.version(1).stores({
      notes: 'id, userId, updatedAt, completed',
      syncQueue: '++id, mutationId, type, entityId, timestamp',
      cacheEntries: 'key, updatedAt',
    });
    this.notes = this.table('notes');
    this.syncQueue = this.table('syncQueue');
    this.cacheEntries = this.table('cacheEntries');
  }
}

export const clientDb = new AppClientDatabase();
