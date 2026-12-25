import { Suspense, lazy, useCallback, useState } from 'react';
import { LanguageProvider, useT } from './i18n.js';
import { describeError, isConfigured } from './lib/supabase.js';
import { useAuth } from './hooks/useAuth.js';
import Header from './components/Header.jsx';
import Spinner from './components/Spinner.jsx';
import { ToastProvider } from './components/Toast.jsx';
import Login from './pages/Login.jsx';
import NotAdmin from './pages/NotAdmin.jsx';
import Products from './pages/Products.jsx';
// Loaded only when opened, so the first screen stays small.
const Orders = lazy(() => import('./pages/Orders.jsx'));
const Stats = lazy(() => import('./pages/Stats.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));

const PAGE_KEY = 'korkmaz_page';

function usePage() {
  const [page, setPage] = useState(() => {
    try {
      const saved = localStorage.getItem(PAGE_KEY);
      return ['orders', 'stats', 'settings'].includes(saved) ? saved : 'products';
    } catch {
      return 'products';
    }
  });
  const change = useCallback((p) => {
    setPage(p);
    window.scrollTo(0, 0);
    try {
      localStorage.setItem(PAGE_KEY, p);
    } catch {
      /* ignore */
    }
  }, []);
  return [page, change];
}

function FullScreenSpinner() {
  return (
    <div className="flex flex-1 items-center justify-center py-24 text-gold">
      <Spinner className="size-8" />
    </div>
  );
}

function AuthedApp() {
  const t = useT();
  const { status, adminError, signIn, signOut, retryAdminCheck } = useAuth();
  const [page, setPage] = usePage();

  if (status === 'loading') {
    return (
      <div className="flex min-h-dvh">
        <FullScreenSpinner />
      </div>
    );
  }
  if (status === 'signedOut') return <Login onSignIn={signIn} />;

  return (
    <div className="flex min-h-dvh flex-col">
      <Header
        onSignOut={signOut}
        page={page}
        onPage={status === 'admin' ? setPage : undefined}
      />
      {status === 'checking' && <FullScreenSpinner />}
      {status === 'notAdmin' && <NotAdmin onSignOut={signOut} />}
      {status === 'error' && (
        <main className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="w-full max-w-sm rounded-2xl bg-surface p-6 text-center shadow-soft">
            <p className="text-sm text-danger">{describeError(adminError, t)}</p>
            <button
              type="button"
              onClick={retryAdminCheck}
              className="mt-4 min-h-11 w-full rounded-xl bg-gold px-4 font-semibold text-on-gold hover:bg-gold-dark"
            >
              {t('products.retry')}
            </button>
          </div>
        </main>
      )}
      {status === 'admin' && page === 'products' && <Products />}
      <Suspense fallback={<FullScreenSpinner />}>
        {status === 'admin' && page === 'orders' && <Orders />}
        {status === 'admin' && page === 'stats' && <Stats onOpenOrders={() => setPage('orders')} />}
        {status === 'admin' && page === 'settings' && <Settings />}
      </Suspense>
    </div>
  );
}

function MissingConfig() {
  const t = useT();
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex flex-1 items-center justify-center px-4">
        <p className="max-w-md rounded-2xl bg-danger-soft p-6 text-center text-sm text-danger">{t('config.missing')}</p>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ToastProvider>{isConfigured ? <AuthedApp /> : <MissingConfig />}</ToastProvider>
    </LanguageProvider>
  );
}
