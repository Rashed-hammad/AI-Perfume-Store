import { useLanguage } from '../i18n.js';

const PAGES = ['products', 'orders', 'stats', 'settings'];

export default function Header({ onSignOut, page, onPage }) {
  const { t, toggle } = useLanguage();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold tracking-wide text-ink">
            {t('app.name')}
          </p>
          <p className="text-xs font-medium uppercase tracking-widest text-gold">{t('app.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-label={t('lang.toggleLabel')}
          className="min-h-11 min-w-11 rounded-full border border-line bg-surface px-3 text-sm font-semibold text-ink shadow-soft transition hover:border-gold hover:text-gold"
        >
          {t('lang.toggle')}
        </button>
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-11 rounded-full px-3 text-sm font-medium text-muted transition hover:bg-gold-soft hover:text-ink"
          >
            {t('auth.signOut')}
          </button>
        )}
      </div>
      {onPage && (
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4" aria-label={t('nav.label')}>
          {PAGES.map((p) => (
            <button
              key={p}
              type="button"
              aria-current={page === p ? 'page' : undefined}
              onClick={() => onPage(p)}
              className={`min-h-11 shrink-0 border-b-2 px-3 text-sm sm:px-4 font-semibold transition ${
                page === p ? 'border-gold text-gold' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              <span>{t(`nav.${p}`)}</span>
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
