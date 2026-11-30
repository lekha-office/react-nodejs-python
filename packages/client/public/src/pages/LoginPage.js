// @ts-check
import { useState } from 'react';
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { router } from '../lib/router.js';
import { authCtrl } from '../lib/controllers/AuthCtrl.js';
import { configCtrl } from '../lib/controllers/ConfigCtrl.js';

export function LoginPage() {
  const auth = useStore(authCtrl);
  const cfg = useStore(configCtrl);

  const [mode, setMode] = useState(/** @type {'login' | 'register'} */ ('login'));
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');

  /** @param {SubmitEvent} e */
  async function handleSubmit(e) {
    e.preventDefault();
    const ok =
      mode === 'login'
        ? await authCtrl.login(email, password)
        : await authCtrl.register(email, displayName, password);

    if (ok) {
      router.navigate('/notes');
    }
  }

  return html`
    <div className="max-w-md mx-auto py-8">
      <form className="surface-card p-6 space-y-4" onSubmit=${handleSubmit}>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            ${mode === 'login' ? 'Sign In' : 'Create Account'}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Authenticate with JWT access & refresh tokens plus CSRF protection.
          </p>
        </div>

        ${auth.error &&
        html`
          <div
            className="p-3 rounded-lg bg-[var(--color-danger-soft)] text-[var(--color-danger)] text-sm font-medium"
            role="alert"
          >
            ${auth.error}
          </div>
        `}

        ${mode === 'register' &&
        html`
          <div className="space-y-1.5">
            <label htmlFor="display-name" className="block text-sm font-semibold">
              Display Name
            </label>
            <input
              id="display-name"
              className="field-input"
              type="text"
              value=${displayName}
              onInput=${(/** @type {InputEvent} */ e) => setDisplayName(/** @type {HTMLInputElement} */ (e.target).value)}
              required
            />
          </div>
        `}

        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-semibold">
            Email
          </label>
          <input
            id="email"
            className="field-input"
            type="email"
            value=${email}
            onInput=${(/** @type {InputEvent} */ e) => setEmail(/** @type {HTMLInputElement} */ (e.target).value)}
            autoComplete="username"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-sm font-semibold">
            Password
          </label>
          <input
            id="password"
            className="field-input"
            type="password"
            value=${password}
            onInput=${(/** @type {InputEvent} */ e) => setPassword(/** @type {HTMLInputElement} */ (e.target).value)}
            autoComplete=${mode === 'login' ? 'current-password' : 'new-password'}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary w-full" disabled=${auth.loading}>
          ${auth.loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
        </button>

        ${cfg.config.features.registration &&
        html`
          <button
            type="button"
            className="btn w-full"
            onClick=${() => {
              setMode(mode === 'login' ? 'register' : 'login');
              authCtrl.clearError();
            }}
          >
            ${mode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign In'}
          </button>
        `}
      </form>
    </div>
  `;
}
