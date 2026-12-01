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
import { BottomSheet } from '../lib/components/ui/BottomSheet.js';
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
  function openEditSheet(note) {
    setEditingNote(note);
    setEditTitle(note.title);
    setEditContent(note.content || '');
  }

  async function saveEditedNote() {
    if (!editingNote || !editTitle.trim()) return;
    await notesCtrl.updateNote(editingNote.id, editTitle, editContent);
    setEditingNote(null);
    toastCtrl.success('Note updated');
  }

  /** @param {SubmitEvent} e */
  async function handleEditSubmit(e) {
    e.preventDefault();
    await saveEditedNote();
  }

  return html`
    <div className="space-y-5">
      <!-- Touch Page Header -->
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Offline-First Notes
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Instant IndexedDB writes with automatic background sync.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
          ${notesState.pendingSyncCount > 0
            ? html`
                <span
                  className="inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums text-[var(--color-warning)] whitespace-nowrap"
                  data-testid="pending-sync-badge"
                >
                  <${Icon} name="alert-circle" size=${16} />
                  <span>${notesState.pendingSyncCount} pending sync</span>
                </span>
              `
            : html`
                <span
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-success)] whitespace-nowrap"
                  data-testid="pending-sync-badge"
                >
                  <${Icon} name="check-circle" size=${16} />
                  <span>All synced</span>
                </span>
              `}

          <${Button}
            variant="outline"
            size="md"
            disabled=${!pwa.isOnline || !auth.isAuthenticated || notesState.syncing}
            onClick=${async () => {
              await notesCtrl.flushSyncQueue();
              toastCtrl.success('Sync queue processed');
            }}
          >
            <${Icon} name="sync" size=${16} />
            <span>${notesState.syncing ? 'Syncing...' : 'Sync Now'}</span>
          </${Button}>
        </div>
      </div>

      ${!auth.isAuthenticated &&
      html`
        <div
          className="surface-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
          role="status"
          data-message-type="info"
        >
          <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
            <${Icon} name="info" size=${18} className="text-[var(--color-primary)] shrink-0" />
            <span>
              Local guest mode active. Notes stay in IndexedDB until you sign in.
            </span>
          </div>
          <${Link}
            href="/login"
            className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-[var(--color-primary-soft)] text-sm font-semibold text-[var(--color-primary)] whitespace-nowrap shrink-0 hover:no-underline active:scale-[0.97] transition-transform"
          >
            Sign in
          </${Link}>
        </div>
      `}

      <!-- Responsive 2-Column Composer + Touch List -->
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <!-- Touch Composer Card -->
        <${Card} className="lg:col-span-4 lg:sticky lg:top-16">
          <${CardHeader}>
            <${CardTitle}>New Note</${CardTitle}>
            <${CardDescription}>
              Saved locally right away—even offline.
            </${CardDescription}>
          </${CardHeader}>
          <${CardContent}>
            <form className="space-y-4" onSubmit=${handleAdd}>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <${Label} htmlFor="note-title">Title</${Label}>
                  <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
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
                  <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                    ${content.length}/${cfg.config.limits.maxNoteBodyLength}
                  </span>
                </div>
                <${Textarea}
                  id="note-content"
                  rows=${3}
                  value=${content}
                  onChange=${setContent}
                  maxLength=${cfg.config.limits.maxNoteBodyLength}
                  placeholder="Optional details or checklist..."
                />
              </div>

              <${Button}
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                data-testid="add-note-btn"
              >
                <${Icon} name="plus" size=${18} />
                <span>Add Note</span>
              </${Button}>
            </form>
          </${CardContent}>
        </${Card}>

        <!-- Touch Filterable Notes List -->
        <${Card} className="lg:col-span-8">
          <div className="p-4 border-b border-[var(--border-hairline)] space-y-3">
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

            <div className="relative">
              <${Icon}
                name="search"
                size=${18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
              />
              <${Input}
                value=${searchQuery}
                onChange=${setSearchQuery}
                placeholder="Search local notes..."
                aria-label="Filter notes"
                className="pl-11"
              />
            </div>
          </div>

          <div className="divide-y divide-[var(--border-hairline)]" aria-label="Notes">
            ${notesState.loading && notesState.notes.length === 0
              ? html`
                  <div className="p-5 space-y-4">
                    ${[0, 1, 2].map(
                      (i) => html`
                        <div key=${i} className="flex items-start gap-3">
                          <${Skeleton} className="w-6 h-6 rounded-lg shrink-0 mt-1" />
                          <div className="flex-1 space-y-2">
                            <${Skeleton} className="h-4 w-2/5" />
                            <${Skeleton} className="h-3.5 w-4/5" />
                          </div>
                        </div>
                      `
                    )}
                  </div>
                `
              : notesState.notes.length === 0
                ? html`
                    <div className="px-5 py-12 text-center space-y-2">
                      <p className="text-base font-semibold text-[var(--text-primary)]">
                        Your local workspace is empty
                      </p>
                      <p className="text-sm text-[var(--text-muted)] max-w-sm mx-auto">
                        Add your first note using the composer. Try switching offline to verify IndexedDB persistence.
                      </p>
                    </div>
                  `
                : filteredNotes.length === 0
                  ? html`
                      <div className="px-5 py-12 text-center space-y-3">
                        <p className="text-base font-semibold text-[var(--text-primary)]">
                          No notes match the current filter
                        </p>
                        <${Button}
                          variant="outline"
                          size="md"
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
                          className="note-list-item px-3 sm:px-4 py-3.5 flex items-start justify-between gap-2 transition-colors active:bg-[var(--bg-subtle)]/60 hover:bg-[var(--bg-subtle)]/40"
                        >
                          <div className="flex items-start gap-1.5 min-w-0 flex-1">
                            <button
                              type="button"
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mt-1.5 rounded-xl shrink-0 cursor-pointer active:scale-[0.94] transition-transform"
                              aria-label=${note.completed ? 'Mark incomplete' : 'Mark complete'}
                              onClick=${() => void notesCtrl.toggleNote(note.id)}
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

                            <div className="min-w-0 flex-1 pt-0.5">
                              <h3
                                className=${`text-base font-semibold leading-snug ${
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
                                  <span className="font-semibold text-[var(--color-warning)]">
                                    Pending sync
                                  </span>
                                `}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 -mt-1">
                            <${Button}
                              variant="ghost"
                              size="icon"
                              aria-label="Edit note"
                              onClick=${() => openEditSheet(note)}
                            >
                              <${Icon} name="edit" size=${18} />
                            </${Button}>
                            <${Button}
                              variant="ghost"
                              size="icon"
                              aria-label="Delete note"
                              className="text-[var(--text-muted)] active:text-[var(--color-danger)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)]"
                              onClick=${async () => {
                                await notesCtrl.deleteNote(note.id);
                                toastCtrl.info('Note deleted');
                              }}
                            >
                              <${Icon} name="trash" size=${18} />
                            </${Button}>
                          </div>
                        </article>
                      `
                    )}
          </div>
        </${Card}>
      </div>

      <!-- Touch Bottom Sheet for Editing Notes -->
      <${BottomSheet}
        open=${Boolean(editingNote)}
        onClose=${() => setEditingNote(null)}
        title="Edit Note"
        description="Updates save to IndexedDB immediately and queue for sync."
        data-testid="edit-note-sheet"
        footer=${html`
          <div className="grid grid-cols-2 gap-3">
            <${Button}
              variant="outline"
              size="lg"
              className="w-full"
              onClick=${() => setEditingNote(null)}
            >
              Cancel
            </${Button}>
            <${Button}
              variant="primary"
              size="lg"
              className="w-full"
              disabled=${!editTitle.trim()}
              onClick=${() => void saveEditedNote()}
            >
              Save Changes
            </${Button}>
          </div>
        `}
      >
        <form className="space-y-4" onSubmit=${handleEditSubmit}>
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
        </form>
      </${BottomSheet}>
    </div>
  `;
}
