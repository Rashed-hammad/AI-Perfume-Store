import { useState } from 'react';
import { useLanguage } from '../i18n.js';
import Spinner from '../components/Spinner.jsx';
import { describeError } from '../lib/supabase.js';

export default function Login({ onSignIn }) {
  const { t, toggle } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError(t('login.missing'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { error: err } = await onSignIn(email.trim(), password);
      if (err) {
        const invalid = err.code === 'invalid_credentials' || /invalid login credentials/i.test(err.message || '');
        setError(invalid ? t('login.wrong') : describeError(err, t));
      }
    } catch (err) {
      setError(describeError(err, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex justify-end p-4">
        <button
          type="button"
          onClick={toggle}
          aria-label={t('lang.toggleLabel')}
          className="min-h-11 min-w-11 rounded-full border border-line bg-surface px-3 text-sm font-semibold shadow-soft transition hover:border-gold hover:text-gold"
        >
          {t('lang.toggle')}
        </button>
      </div>
      <main className="flex flex-1 items-start justify-center px-4 pt-6 sm:items-center sm:pt-0">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <p className="text-2xl font-semibold tracking-wide">{t('app.name')}</p>
            <p className="mt-1 text-xs font-medium uppercase tracking-widest text-gold">{t('login.subtitle')}</p>
          </div>
          <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-2xl bg-surface p-6 shadow-soft">
            <h1 className="text-lg font-semibold">{t('login.title')}</h1>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-muted">{t('login.email')}</span>
              <input
                type="email"
                dir="ltr"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 text-start text-base outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-muted">{t('login.password')}</span>
              <input
                type="password"
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 text-start text-base outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
              />
            </label>
            {error && (
              <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 font-semibold text-on-gold shadow-soft transition hover:bg-gold-dark disabled:opacity-60"
            >
              {busy && <Spinner />}
              <span>{t('login.submit')}</span>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
