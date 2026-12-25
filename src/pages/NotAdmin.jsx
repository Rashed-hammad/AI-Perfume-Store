import { useT } from '../i18n.js';

export default function NotAdmin({ onSignOut }) {
  const t = useT();
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-2xl bg-surface p-6 text-center shadow-soft">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-gold-soft text-xl text-gold">
          🔒
        </div>
        <h1 className="text-lg font-semibold">{t('notAdmin.title')}</h1>
        <p className="mt-2 text-sm text-muted">{t('notAdmin.body')}</p>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-6 min-h-11 w-full rounded-xl bg-gold px-4 font-semibold text-on-gold shadow-soft transition hover:bg-gold-dark"
        >
          {t('auth.signOut')}
        </button>
      </div>
    </main>
  );
}
