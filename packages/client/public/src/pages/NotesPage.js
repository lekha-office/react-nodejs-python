// @ts-check
import { useEffect, useMemo, useState } from 'react';
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { Link } from '../lib/router.js';
import { notesCtrl } from '../lib/controllers/NotesCtrl.js';
import { authCtrl } from '../lib/controllers/AuthCtrl.js';
import { configCtrl } from '../lib/controllers/ConfigCtrl.js';
import { toastCtrl } from '../lib/controllers/ToastCtrl.js';
import { pwaService } from '../lib/services/pwa.js';
import { Icon } from '../lib/components/Icon.js';
import { Button } from '../lib/components/ui/Button.js';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../lib/components/ui/Card.js';
import { Input, Label, Textarea } from '../lib/components/ui/Input.js';
import { SegmentedTabs } from '../lib/components/ui/Tabs.js';
import { Dialog } from '../lib/components/ui/Dialog.js';
import { Skeleton } from '../lib/components/ui/Skeleton.js';

export function NotesPage() {
  const notesState = useStore(notesCtrl);
  const auth = useStore(authCtrl);
  const cfg = useStore(configCtrl);
  const pwa = useStore(pwaService);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all');

  const [editingNote, setEditingNote] = useState(
    /** @type {import('@boilerplate/shared-lib').NoteItem | null} */ (null)
  );
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    void notesCtrl.loadNotes();
  }, [auth.user?.id]);

  const counts = useMemo(() => {
    let active = 0;
    let completed = 0;
    let pending = 0;
    for (const n of notesState.notes) {
      if (n.completed) completed++;
      else active++;
      if (n.pendingSync) pending++;
    }
    return { all: notesState.notes.length, active, completed, pending };
  }, [notesState.notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notesState.notes.filter((note) => {
      if (filterTab === 'active' && note.completed) return false;
      if (filterTab === 'completed' && !note.completed) return false;
      if (filterTab === 'pending' && !note.pendingSync) return false;
      if (q) {
        const matchesTitle = note.title.toLowerCase().includes(q);
        const matchesBody = (note.content || '').toLowerCase().includes(q);
        if (!matchesTitle && !matchesBody) return false;
      }
      return true;
    });
  }, [notesState.notes, filterTab, searchQuery]);

  /** @param {SubmitEvent} e */
  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim()) return;
    await notesCtrl.createNote(title, content);
    setTitle('');
    setContent('');
    toastCtrl.success(
      pwa.isOnline && auth.isAuthenticated ? 'Note saved and synced' : 'Note saved locally',
      pwa.isOnline && auth.isAuthenticated ? undefined : 'Queued in IndexedDB for automatic sync.'
    );
  }

  /** @param {import('@boilerplate/shared-lib').NoteItem} note */
  function openEditDialog(note) {
    setEditingNote(note);
    setEditTitle(note.title);
    setEditContent(note.content || '');
  }

  /** @param {SubmitEvent} e */
  async function handleEditSave(e) {
    e.preventDefault();
    if (!editingNote || !editTitle.trim()) return;
    await notesCtrl.updateNote(editingNote.id, editTitle, editContent);
    setEditingNote(null);
    toastCtrl.success('Note updated');
  }

  return html`
    <div className="space-y-6">
      <!-- Page Header -->
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border-color)]">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Offline-First Notes
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Optimistic IndexedDB writes with an automatic background mutation sync queue.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          ${notesState.pendingSyncCount > 0
            ? html`
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums text-[var(--color-warning)] whitespace-nowrap"
                  data-testid="pending-sync-badge"
                >
                  <${Icon} name="alert-circle" size=${14} />
                  <span>${notesState.pendingSyncCount} pending sync</span>
                </span>
              `
            : html`
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-success)] whitespace-nowrap"
                  data-testid="pending-sync-badge"
                >
                  <${Icon} name="check-circle" size=${14} />
                  <span>All synced</span>
                </span>
              `}

          <${Button}
            variant="outline"
            size="sm"
            disabled=${!pwa.isOnline || !auth.isAuthenticated || notesState.syncing}
            onClick=${async () => {
              await notesCtrl.flushSyncQueue();
              toastCtrl.success('Sync queue processed');
            }}
          >
            <${Icon} name="sync" size=${14} />
            <span>${notesState.syncing ? 'Syncing...' : 'Sync Now'}</span>
          </${Button}>
        </div>
      </div>

      ${!auth.isAuthenticated &&
      html`
        <div className="surface-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm bg-[var(--bg-subtle)]/60">
          <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
            <${Icon} name="info" size=${16} className="text-[var(--color-primary)] shrink-0" />
            <span>
              Local guest mode active. Notes are stored in IndexedDB on this browser until you sign in.
            </span>
          </div>
          <${Link}
            href="/login"
            className="text-xs font-semibold text-[var(--color-primary)] hover:underline whitespace-nowrap shrink-0"
          >
            Sign in
          </${Link}>
        </div>
      `}

      <!-- 2-Column Modern React Composer + Workbench -->
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Composer Panel -->
        <${Card} className="lg:col-span-4 lg:sticky lg:top-20">
          <${CardHeader}>
            <${CardTitle}>New Note</${CardTitle}>
            <${CardDescription}>
              Saved instantaneously—even with network disconnected.
            </${CardDescription}>
          </${CardHeader}>
          <${CardContent}>
            <form className="space-y-4" onSubmit=${handleAdd}>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <${Label} htmlFor="note-title">Title</${Label}>
                  <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    ${title.length}/${cfg.config.limits.maxNoteTitleLength}
                  </span>
                </div>
                <${Input}
                  id="note-title"
                  value=${title}
                  onChange=${setTitle}
                  maxLength=${cfg.config.limits.maxNoteTitleLength}
                  placeholder="Write a concise title..."
                  required=${true}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <${Label} htmlFor="note-content">Details</${Label}>
                  <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    ${content.length}/${cfg.config.limits.maxNoteBodyLength}
                  </span>
                </div>
                <${Textarea}
                  id="note-content"
                  rows=${4}
                  value=${content}
                  onChange=${setContent}
                  maxLength=${cfg.config.limits.maxNoteBodyLength}
                  placeholder="Optional notes, checklist items, or context..."
                />
              </div>

              <${Button}
                type="submit"
                variant="primary"
                className="w-full"
                data-testid="add-note-btn"
              >
                <${Icon} name="plus" size=${15} />
                <span>Add Note</span>
              </${Button}>
            </form>
          </${CardContent}>
        </${Card}>

        <!-- Filterable Notes Workbench -->
        <${Card} className="lg:col-span-8">
          <div className="p-4 border-b border-[var(--border-color)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <${SegmentedTabs}
              value=${filterTab}
              onChange=${setFilterTab}
              ariaLabel="Filter notes"
              options=${[
                { value: 'all', label: 'All', count: counts.all },
                { value: 'active', label: 'Active', count: counts.active },
                { value: 'completed', label: 'Completed', count: counts.completed },
                { value: 'pending', label: 'Pending', count: counts.pending },
              ]}
            />

            <div className="relative w-full sm:w-56">
              <${Icon}
                name="search"
                size=${14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
              />
              <${Input}
                value=${searchQuery}
                onChange=${setSearchQuery}
                placeholder="Filter notes..."
                aria-label="Filter notes"
                className="pl-8 min-h-[36px] text-xs"
              />
            </div>
          </div>

          <div className="divide-y divide-[var(--border-color)]" aria-label="Notes">
            ${notesState.loading && notesState.notes.length === 0
              ? html`
                  <div className="p-5 space-y-4">
                    ${[0, 1, 2].map(
                      (i) => html`
                        <div key=${i} className="flex items-start gap-3">
                          <${Skeleton} className="w-5 h-5 shrink-0 mt-0.5" />
                          <div className="flex-1 space-y-2">
                            <${Skeleton} className="h-4 w-2/5" />
                            <${Skeleton} className="h-3 w-4/5" />
                          </div>
                        </div>
                      `
                    )}
                  </div>
                `
              : notesState.notes.length === 0
                ? html`
                    <div className="px-6 py-14 text-center space-y-2">
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        Your local workspace is empty
                      </p>
                      <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                        Create a note in the composer on the left. Try toggling offline mode to verify IndexedDB persistence.
                      </p>
                    </div>
                  `
                : filteredNotes.length === 0
                  ? html`
                      <div className="px-6 py-12 text-center space-y-3">
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          No notes match the current filter
                        </p>
                        <${Button}
                          variant="outline"
                          size="sm"
                          onClick=${() => {
                            setFilterTab('all');
                            setSearchQuery('');
                          }}
                        >
                          Clear Filters
                        </${Button}>
                      </div>
                    `
                  : filteredNotes.map(
                      (note) => html`
                        <article
                          key=${note.id}
                          className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-[var(--bg-subtle)]/40 transition-colors"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <button
                              type="button"
                              className=${`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                note.completed
                                  ? 'bg-[var(--action-primary)] border-[var(--action-primary)] text-[var(--action-primary-contrast)]'
                                  : 'border-[var(--border-strong)] bg-transparent hover:border-[var(--color-primary)]'
                              }`}
                              aria-label=${note.completed ? 'Mark incomplete' : 'Mark complete'}
                              onClick=${() => void notesCtrl.toggleNote(note.id)}
                            >
                              ${note.completed && html`<${Icon} name="check" size=${12} />`}
                            </button>

                            <div className="min-w-0">
                              <h3
                                className=${`text-sm font-semibold leading-snug ${
                                  note.completed
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                ${note.title}
                              </h3>
                              ${note.content &&
                              html`
                                <p className="text-sm text-[var(--text-secondary)] mt-1 break-words whitespace-pre-wrap">
                                  ${note.content}
                                </p>
                              `}
                              <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-[var(--text-muted)] tabular-nums">
                                <span>Updated ${new Date(note.updatedAt).toLocaleString()}</span>
                                ${note.pendingSync &&
                                html`
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-[var(--color-warning)]">Pending sync</span>
                                `}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <${Button}
                              variant="ghost"
                              size="icon"
                              aria-label="Edit note"
                              onClick=${() => openEditDialog(note)}
                            >
                              <${Icon} name="edit" size=${15} />
                            </${Button}>
                            <${Button}
                              variant="ghost"
                              size="icon"
                              aria-label="Delete note"
                              className="hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)]"
                              onClick=${async () => {
                                await notesCtrl.deleteNote(note.id);
                                toastCtrl.info('Note deleted');
                              }}
                            >
                              <${Icon} name="trash" size=${15} />
                            </${Button}>
                          </div>
                        </article>
                      `
                    )}
          </div>
        </${Card}>
      </div>

      <!-- Edit Note Dialog -->
      <${Dialog}
        open=${Boolean(editingNote)}
        onClose=${() => setEditingNote(null)}
        title="Edit Note"
        description="Changes save locally to IndexedDB immediately and queue for sync."
      >
        <form className="space-y-4" onSubmit=${handleEditSave}>
          <div className="space-y-1.5">
            <${Label} htmlFor="edit-note-title">Title</${Label}>
            <${Input}
              id="edit-note-title"
              value=${editTitle}
              onChange=${setEditTitle}
              maxLength=${cfg.config.limits.maxNoteTitleLength}
              required=${true}
            />
          </div>
          <div className="space-y-1.5">
            <${Label} htmlFor="edit-note-content">Details</${Label}>
            <${Textarea}
              id="edit-note-content"
              rows=${4}
              value=${editContent}
              onChange=${setEditContent}
              maxLength=${cfg.config.limits.maxNoteBodyLength}
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <${Button} variant="outline" onClick=${() => setEditingNote(null)}>
              Cancel
            </${Button}>
            <${Button} type="submit" variant="primary">
              Save Changes
            </${Button}>
          </div>
        </form>
      </${Dialog}>
    </div>
  `;
}
