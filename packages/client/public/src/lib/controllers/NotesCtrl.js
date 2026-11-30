// @ts-check
import { sanitizeText } from '@boilerplate/shared-lib';
import { authFetch } from '../api/authFetch.js';
import { safeAuthFetch } from '../api/safeApi.js';
import { clientDb } from '../db/clientDb.js';
import { pwaService } from '../services/pwa.js';
import { authCtrl } from './AuthCtrl.js';
import { errorCtrl } from './ErrorCtrl.js';
import { formatHttpError } from '../utils/errorFormatter.js';

/**
 * @typedef {import('@boilerplate/shared-lib').NoteItem} NoteItem
 * @typedef {import('@boilerplate/shared-lib').SyncMutation} SyncMutation
 * @typedef {{
 *   notes: NoteItem[];
 *   pendingSyncCount: number;
 *   loading: boolean;
 *   syncing: boolean;
 *   lastSyncedAt: string | null;
 *   statusMessage: string | null;
 * }} NotesSnapshot
 */

export class NotesCtrl {
  constructor() {
    /** @private */
    this._initialized = false;
    /** @private @type {Set<() => void>} */
    this._listeners = new Set();
    /** @private @type {NotesSnapshot} */
    this._snapshot = {
      notes: [],
      pendingSyncCount: 0,
      loading: false,
      syncing: false,
      lastSyncedAt: null,
      statusMessage: null,
    };
  }

  /** @param {() => void} listener */
  subscribe = (listener) => {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  };

  /** @returns {NotesSnapshot} */
  getSnapshot = () => this._snapshot;

  get notes() {
    return this._snapshot.notes;
  }

  get pendingSyncCount() {
    return this._snapshot.pendingSyncCount;
  }

  get loading() {
    return this._snapshot.loading;
  }

  get syncing() {
    return this._snapshot.syncing;
  }

  get lastSyncedAt() {
    return this._snapshot.lastSyncedAt;
  }

  get statusMessage() {
    return this._snapshot.statusMessage;
  }

  /**
   * @private
   * @param {Partial<NotesSnapshot>} patch
   */
  _setState(patch) {
    this._snapshot = { ...this._snapshot, ...patch };
    for (const listener of this._listeners) {
      listener();
    }
  }

  init() {
    if (typeof window === 'undefined' || this._initialized) return;
    this._initialized = true;

    window.addEventListener('online', () => {
      void this.flushSyncQueue();
    });
  }

  /** @private @returns {string} */
  getCurrentUserId() {
    return authCtrl.user?.id || 'local-guest';
  }

  async refreshPendingCount() {
    try {
      const count = await clientDb.syncQueue.count();
      this._setState({ pendingSyncCount: count });
    } catch {
      this._setState({ pendingSyncCount: 0 });
    }
  }

  async loadNotes() {
    this._setState({ loading: true });
    const userId = this.getCurrentUserId();

    try {
      const local = await clientDb.notes.where('userId').equals(userId).toArray();
      local.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      this._setState({ notes: local });
      await this.refreshPendingCount();
    } catch {
      // Ignore IndexedDB unavailability
    } finally {
      this._setState({ loading: false });
    }

    if (pwaService.isOnline && authCtrl.isAuthenticated) {
      await this.flushSyncQueue();
      await this.fetchRemoteNotes();
    }
  }

  /** @private */
  async fetchRemoteNotes() {
    try {
      /** @type {import('../api/safeApi.js').SafeApiResult<{ notes: NoteItem[] }>} */
      const result = await safeAuthFetch('/api/notes');
      if (!result.ok || !result.data) {
        if (result.status >= 500) {
          errorCtrl.push(formatHttpError(result.status, result.error ?? undefined).summary, 'network');
        }
        return;
      }

      const userId = this.getCurrentUserId();
      const pending = await clientDb.syncQueue.toArray();
      const pendingIds = new Set(pending.map((m) => m.entityId));

      const localOptimistic = this._snapshot.notes.filter((n) => pendingIds.has(n.id));
      /** @type {Map<string, NoteItem>} */
      const mergedMap = new Map();
      for (const remoteNote of result.data.notes) {
        mergedMap.set(remoteNote.id, remoteNote);
      }
      for (const opt of localOptimistic) {
        mergedMap.set(opt.id, opt);
      }

      const merged = Array.from(mergedMap.values()).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
      this._setState({ notes: merged, lastSyncedAt: new Date().toISOString() });

      await clientDb.notes.where('userId').equals(userId).delete();
      if (merged.length > 0) {
        await clientDb.notes.bulkPut(merged);
      }
    } catch {
      // Offline or transient error: keep local notes
    }
  }

  /**
   * @param {string} title
   * @param {string} content
   */
  async createNote(title, content) {
    const trimmedTitle = sanitizeText(title, 120);
    if (!trimmedTitle) return;

    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const userId = this.getCurrentUserId();

    /** @type {NoteItem} */
    const newNote = {
      id,
      userId,
      title: trimmedTitle,
      content: sanitizeText(content, 4000),
      completed: false,
      createdAt: now,
      updatedAt: now,
      pendingSync: true,
    };

    this._setState({ notes: [newNote, ...this._snapshot.notes] });
    await clientDb.notes.put(newNote).catch(() => {});

    await this.enqueueMutation({
      mutationId: crypto.randomUUID(),
      type: 'upsert_note',
      entityId: id,
      payload: {
        title: newNote.title,
        content: newNote.content,
        completed: false,
        updatedAt: now,
      },
      timestamp: now,
    });

    if (pwaService.isOnline && authCtrl.isAuthenticated) {
      await this.flushSyncQueue();
    }
  }

  /** @param {string} id */
  async toggleNote(id) {
    const target = this._snapshot.notes.find((n) => n.id === id);
    if (!target) return;

    const now = new Date().toISOString();
    /** @type {NoteItem} */
    const updated = {
      ...target,
      completed: !target.completed,
      updatedAt: now,
      pendingSync: true,
    };

    this._setState({
      notes: this._snapshot.notes.map((n) => (n.id === id ? updated : n)),
    });
    await clientDb.notes.put(updated).catch(() => {});

    await this.enqueueMutation({
      mutationId: crypto.randomUUID(),
      type: 'upsert_note',
      entityId: id,
      payload: {
        title: updated.title,
        content: updated.content,
        completed: updated.completed,
        updatedAt: now,
      },
      timestamp: now,
    });

    if (pwaService.isOnline && authCtrl.isAuthenticated) {
      await this.flushSyncQueue();
    }
  }

  /**
   * Updates an existing note's title and content offline-first and queues a sync mutation.
   * @param {string} id
   * @param {string} title
   * @param {string} content
   */
  async updateNote(id, title, content) {
    const target = this._snapshot.notes.find((n) => n.id === id);
    if (!target) return;

    const trimmedTitle = sanitizeText(title, 120);
    if (!trimmedTitle) return;

    const now = new Date().toISOString();
    /** @type {NoteItem} */
    const updated = {
      ...target,
      title: trimmedTitle,
      content: sanitizeText(content, 4000),
      updatedAt: now,
      pendingSync: true,
    };

    this._setState({
      notes: this._snapshot.notes.map((n) => (n.id === id ? updated : n)),
    });
    await clientDb.notes.put(updated).catch(() => {});

    await this.enqueueMutation({
      mutationId: crypto.randomUUID(),
      type: 'upsert_note',
      entityId: id,
      payload: {
        title: updated.title,
        content: updated.content,
        completed: updated.completed,
        updatedAt: now,
      },
      timestamp: now,
    });

    if (pwaService.isOnline && authCtrl.isAuthenticated) {
      await this.flushSyncQueue();
    }
  }

  /** @param {string} id */
  async deleteNote(id) {
    const now = new Date().toISOString();
    this._setState({
      notes: this._snapshot.notes.filter((n) => n.id !== id),
    });
    await clientDb.notes.delete(id).catch(() => {});

    await this.enqueueMutation({
      mutationId: crypto.randomUUID(),
      type: 'delete_note',
      entityId: id,
      timestamp: now,
    });

    if (pwaService.isOnline && authCtrl.isAuthenticated) {
      await this.flushSyncQueue();
    }
  }

  /**
   * @private
   * @param {SyncMutation} mutation
   */
  async enqueueMutation(mutation) {
    try {
      await clientDb.syncQueue.add(mutation);
      await this.refreshPendingCount();
    } catch {
      // Ignore IndexedDB error
    }
  }

  async flushSyncQueue() {
    if (this._snapshot.syncing || !pwaService.isOnline || !authCtrl.isAuthenticated) {
      return;
    }

    const queue = await clientDb.syncQueue.toArray().catch(() => []);
    if (queue.length === 0) {
      await this.refreshPendingCount();
      return;
    }

    this._setState({ syncing: true });
    try {
      const res = await authFetch('/api/notes/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mutations: queue }),
      });

      if (res.ok) {
        /** @type {import('@boilerplate/shared-lib').ApiResponse<{ applied: number; notes: NoteItem[] }>} */
        const json = await res.json();
        if (json.success && json.data) {
          const ids = queue.map((m) => m.id).filter((id) => id !== undefined);
          await clientDb.syncQueue.bulkDelete(ids);
          const userId = this.getCurrentUserId();
          await clientDb.notes.where('userId').equals(userId).delete();
          if (json.data.notes.length > 0) {
            await clientDb.notes.bulkPut(json.data.notes);
          }
          this._setState({
            notes: json.data.notes,
            lastSyncedAt: new Date().toISOString(),
            statusMessage: `Synced ${json.data.applied} offline change(s)`,
          });
        }
      }
    } catch {
      // Retain queue on network/5xx error without burning data
    } finally {
      this._setState({ syncing: false });
      await this.refreshPendingCount();
    }
  }
}

export const notesCtrl = new NotesCtrl();
