// @ts-check
import { useEffect, useState } from 'react';
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { Link } from '../lib/router.js';
import { notesCtrl } from '../lib/controllers/NotesCtrl.js';
import { authCtrl } from '../lib/controllers/AuthCtrl.js';
import { configCtrl } from '../lib/controllers/ConfigCtrl.js';
import { pwaService } from '../lib/services/pwa.js';
import { Icon } from '../lib/components/Icon.js';

export function NotesPage() {
  const notesState = useStore(notesCtrl);
  const auth = useStore(authCtrl);
  const cfg = useStore(configCtrl);
  const pwa = useStore(pwaService);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    void notesCtrl.loadNotes();
  }, [auth.user?.id]);

  /** @param {SubmitEvent} e */
  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim()) return;
    await notesCtrl.createNote(title, content);
    setTitle('');
    setContent('');
  }

  return html`
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--border-color)]">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight mb-1">Offline-First Notes</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Stored immediately in IndexedDB with a durable mutation queue that flushes automatically on reconnect.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          ${notesState.pendingSyncCount > 0
            ? html`
                <span
                  className="text-sm font-semibold tabular-nums text-[var(--color-warning)] whitespace-nowrap"
                  data-testid="pending-sync-badge"
                >
                  ${notesState.pendingSyncCount} pending sync
                </span>
              `
            : html`
                <span
                  className="text-sm font-medium text-[var(--color-success)] whitespace-nowrap"
                  data-testid="pending-sync-badge"
                >
                  All synced
                </span>
              `}

          <button
            type="button"
            className="btn"
            disabled=${!pwa.isOnline || !auth.isAuthenticated || notesState.syncing}
            onClick=${() => void notesCtrl.flushSyncQueue()}
          >
            <${Icon} name="sync" size=${15} />
            <span>${notesState.syncing ? 'Syncing...' : 'Sync Now'}</span>
          </button>
        </div>
      </div>

      ${!auth.isAuthenticated &&
      html`
        <div className="surface-card p-4 bg-[var(--color-primary-soft)] text-sm">
          <span>
            You are currently in <strong>local guest mode</strong>. Notes save to IndexedDB on this device.
            <${Link} href="/login" className="ml-1 font-semibold underline text-[var(--color-primary)]">
              Sign in
            </${Link}> to synchronize across devices.
          </span>
        </div>
      `}

      <form className="surface-card p-5 space-y-4" onSubmit=${handleAdd}>
        <div className="space-y-1.5">
          <label htmlFor="note-title" className="block text-sm font-semibold">
            Title
          </label>
          <input
            id="note-title"
            className="field-input"
            type="text"
            value=${title}
            onInput=${(/** @type {InputEvent} */ e) => setTitle(/** @type {HTMLInputElement} */ (e.target).value)}
            maxLength=${cfg.config.limits.maxNoteTitleLength}
            placeholder="Add an offline-capable note..."
            autoComplete="off"
            data-form-type="other"
            spellCheck=${false}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="note-content" className="block text-sm font-semibold">
            Details
          </label>
          <textarea
            id="note-content"
            className="field-input"
            rows=${2}
            value=${content}
            onInput=${(/** @type {InputEvent} */ e) => setContent(/** @type {HTMLTextAreaElement} */ (e.target).value)}
            maxLength=${cfg.config.limits.maxNoteBodyLength}
            placeholder="Optional details..."
            autoComplete="off"
            data-form-type="other"
            spellCheck=${false}
          ></textarea>
        </div>

        <div>
          <button type="submit" className="btn btn-primary" data-testid="add-note-btn">
            <${Icon} name="plus" size=${16} />
            <span>Add Note</span>
          </button>
        </div>
      </form>

      <section className="space-y-3" aria-label="Notes">
        ${notesState.loading && notesState.notes.length === 0
          ? html`<p className="text-sm text-[var(--text-muted)] py-4">Loading local notes...</p>`
          : notesState.notes.length === 0
            ? html`
                <div className="surface-card p-8 text-center">
                  <p className="text-sm text-[var(--text-muted)]">
                    No notes yet. Create one above—even while offline.
                  </p>
                </div>
              `
            : notesState.notes.map(
                (note) => html`
                  <article
                    key=${note.id}
                    className="surface-card p-4 flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        className=${`mt-0.5 w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          note.completed
                            ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white'
                            : 'border-[var(--color-primary)] text-[var(--color-primary)] bg-transparent'
                        }`}
                        aria-label=${note.completed ? 'Mark incomplete' : 'Mark complete'}
                        onClick=${() => void notesCtrl.toggleNote(note.id)}
                      >
                        ${note.completed && html`<${Icon} name="check" size=${14} />`}
                      </button>
                      <div className="min-w-0">
                        <h3
                          className=${`text-base font-semibold ${
                            note.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          ${note.title}
                        </h3>
                        ${note.content &&
                        html`<p className="text-sm text-[var(--text-muted)] mt-1 break-words">${note.content}</p>`}
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-[var(--text-muted)] tabular-nums">
                          <span>Updated ${new Date(note.updatedAt).toLocaleString()}</span>
                          ${note.pendingSync &&
                          html`
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[var(--color-warning)]">Pending sync</span>
                          `}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-danger shrink-0"
                      aria-label="Delete note"
                      onClick=${() => void notesCtrl.deleteNote(note.id)}
                    >
                      <${Icon} name="trash" size=${15} />
                    </button>
                  </article>
                `
              )}
      </section>
    </div>
  `;
}
