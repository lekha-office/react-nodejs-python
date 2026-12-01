// @ts-check
import { useState } from 'react';
import { html } from '../lib/html.js';
import { useStore } from '../lib/store.js';
import { router } from '../lib/router.js';
import { authCtrl } from '../lib/controllers/AuthCtrl.js';
import { configCtrl } from '../lib/controllers/ConfigCtrl.js';
import { toastCtrl } from '../lib/controllers/ToastCtrl.js';
import { Icon } from '../lib/components/Icon.js';
import { Button } from '../lib/components/ui/Button.js';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../lib/components/ui/Card.js';
import { Input, Label } from '../lib/components/ui/Input.js';
import { SegmentedTabs } from '../lib/components/ui/Tabs.js';

export function LoginPage() {
  const auth = useStore(authCtrl);
  const cfg = useStore(configCtrl);

  const [mode, setMode] = useState(/** @type {'login' | 'register'} */ ('login'));
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  /** @param {SubmitEvent} e */
  async function handleSubmit(e) {
    e.preventDefault();
    const ok =
      mode === 'login'
        ? await authCtrl.login(email, password)
        : await authCtrl.register(email, displayName, password);

    if (ok) {
      toastCtrl.success(mode === 'login' ? 'Signed in successfully' : 'Account created');
      router.navigate('/notes');
    }
  }

  return html`
    <div className="max-w-4xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <!-- Touch Auth Form Panel (first on mobile so keyboard & inputs are immediately reachable) -->
        <${Card} className="order-1 lg:order-2 lg:col-span-7">
          <${CardHeader} className="space-y-4">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                ${mode === 'login' ? 'Sign In' : 'Create Account'}
              </h1>
              <p className="text-sm text-[var(--text-muted)] mt-1">
                ${mode === 'login'
                  ? 'Enter your credentials to synchronize your workspace.'
                  : 'Register a new account to enable multi-device note syncing.'}
              </p>
            </div>

            ${cfg.config.features.registration &&
            html`
              <${SegmentedTabs}
                value=${mode}
                onChange=${(/** @type {string} */ val) => {
                  setMode(val === 'register' ? 'register' : 'login');
                  authCtrl.clearError();
                }}
                ariaLabel="Authentication mode"
                options=${[
                  { value: 'login', label: 'Sign In' },
                  { value: 'register', label: 'Create Account' },
                ]}
              />
            `}
          </${CardHeader}>

          <${CardContent}>
            <form className="space-y-4" onSubmit=${handleSubmit}>
              ${auth.error &&
              html`
                <div
                  className="p-3.5 rounded-xl border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)] text-sm font-medium flex items-center gap-2.5"
                  role="alert"
                  data-message-type="error"
                >
                  <${Icon} name="alert-circle" size=${18} className="shrink-0" />
                  <span>${auth.error}</span>
                </div>
              `}

              ${mode === 'register' &&
              html`
                <div className="space-y-1.5">
                  <${Label} htmlFor="display-name">Display Name</${Label}>
                  <${Input}
                    id="display-name"
                    type="text"
                    value=${displayName}
                    onChange=${setDisplayName}
                    placeholder="Alex Morgan"
                    autoComplete="name"
                    required=${true}
                  />
                </div>
              `}

              <div className="space-y-1.5">
                <${Label} htmlFor="email">Email</${Label}>
                <${Input}
                  id="email"
                  type="email"
                  value=${email}
                  onChange=${setEmail}
                  placeholder="you@example.com"
                  autoComplete="username"
                  required=${true}
                />
              </div>

              <div className="space-y-1.5">
                <${Label} htmlFor="password">Password</${Label}>
                <div className="relative">
                  <${Input}
                    id="password"
                    type=${showPassword ? 'text' : 'password'}
                    value=${password}
                    onChange=${setPassword}
                    placeholder="Enter your password"
                    autoComplete=${mode === 'login' ? 'current-password' : 'new-password'}
                    required=${true}
                    className="pr-14"
                  />
                  <button
                    type="button"
                    onClick=${() => setShowPassword((v) => !v)}
                    aria-label=${showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-[var(--text-muted)] active:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                  >
                    <${Icon} name=${showPassword ? 'eye-off' : 'eye'} size=${18} />
                  </button>
                </div>
              </div>

              <div className="pt-2 space-y-3">
                <${Button}
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled=${auth.loading}
                >
                  ${auth.loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
                </${Button}>

                ${cfg.config.features.demoMode &&
                mode === 'login' &&
                html`
                  <${Button}
                    variant="outline"
                    size="md"
                    className="w-full"
                    onClick=${() => {
                      setEmail('demo@example.com');
                      setPassword('DemoPassword123!');
                      authCtrl.clearError();
                      toastCtrl.info('Demo credentials filled');
                    }}
                  >
                    Use Demo Credentials
                  </${Button}>
                `}
              </div>
            </form>
          </${CardContent}>
        </${Card}>

        <!-- Security Info Card -->
        <${Card} className="order-2 lg:order-1 lg:col-span-5 flex flex-col justify-between bg-[var(--bg-subtle)]/50">
          <${CardHeader}>
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--action-primary)] text-[var(--action-primary-contrast)] mb-3">
              <${Icon} name="shield" size=${20} />
            </div>
            <${CardTitle}>Secure Offline-First Auth</${CardTitle}>
            <${CardDescription}>
              Short-lived JWT access tokens, HttpOnly refresh cookies, and double-submit HMAC CSRF verification.
            </${CardDescription}>
          </${CardHeader}>

          <${CardContent} className="space-y-4">
            <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
              <li className="flex items-start gap-2.5">
                <${Icon} name="check" size=${16} className="text-[var(--color-primary)] shrink-0 mt-0.5" />
                <span>Automatic token refresh on expired sessions</span>
              </li>
              <li className="flex items-start gap-2.5">
                <${Icon} name="check" size=${16} className="text-[var(--color-primary)] shrink-0 mt-0.5" />
                <span>Offline notes flush automatically once signed in</span>
              </li>
              <li className="flex items-start gap-2.5">
                <${Icon} name="check" size=${16} className="text-[var(--color-primary)] shrink-0 mt-0.5" />
                <span>Cached identity retained safely during network blips</span>
              </li>
            </ul>
          </${CardContent}>
        </${Card}>
      </div>
    </div>
  `;
}
