import { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import { GENDERS, formatPrice, useT } from '../i18n.js';
import { describeError } from '../lib/supabase.js';
import { stockStatus } from '../lib/productStatus.js';
import { useProducts } from '../hooks/useProducts.js';
import ProductCard from '../components/ProductCard.jsx';
import ProductTable from '../components/ProductTable.jsx';
import Spinner from '../components/Spinner.jsx';
import StockModal from '../components/StockModal.jsx';
import ProductFormModal from '../components/ProductFormModal.jsx';
import { useToast } from '../components/Toast.jsx';
import Chip from '../components/Chip.jsx';
import { shopSaleError } from '../lib/shopSale.js';
// Loaded only when opened.
const ShopSaleModal = lazy(() => import('../components/ShopSaleModal.jsx'));

function Skeleton() {
  return (
    <ul className="grid gap-3" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} className="animate-pulse rounded-2xl border border-line bg-surface p-4 shadow-soft">
          <div className="flex justify-between gap-3">
            <div className="flex-1 space-y-2">
              <div className="h-4 w-2/3 rounded bg-line" />
              <div className="h-3 w-1/3 rounded bg-line" />
            </div>
            <div className="h-5 w-16 rounded-full bg-line" />
          </div>
          <div className="mt-4 h-3 w-1/2 rounded bg-line" />
          <div className="mt-4 h-11 rounded-xl bg-line/60" />
        </li>
      ))}
    </ul>
  );
}

export default function Products() {
  const t = useT();
  const toast = useToast();
  const { products, loading, loaded, error, reload, addStock, insertProduct, updateProduct, recordShopSale } =
    useProducts();
  const [saleOpen, setSaleOpen] = useState(false);

  /** Returns true on success (the modal then closes). */
  const confirmSale = useCallback(
    async (items, notes) => {
      try {
        const res = await recordShopSale(items, notes);
        toast.success(t('sale.done', { n: res.order_id, total: formatPrice(res.total) }));
        setSaleOpen(false);
        return true;
      } catch (err) {
        toast.error(shopSaleError(err, t, products));
        if (err?.code === 'not_enough_stock') reload(); // someone (the bot) sold it meanwhile
        return false;
      }
    },
    [recordShopSale, toast, t, products, reload]
  );

  const [query, setQuery] = useState('');
  const [gender, setGender] = useState('all');
  const [lowOnly, setLowOnly] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [stockId, setStockId] = useState(null);
  // null = closed, 'new' = add mode, number = id being edited
  const [formTarget, setFormTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (!showHidden && !p.active) return false;
      if (gender !== 'all' && p.gender !== gender) return false;
      if (lowOnly && stockStatus(p) === 'in') return false;
      if (q && !`${p.name ?? ''} ${p.brand ?? ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, query, gender, lowOnly, showHidden]);

  const summary = useMemo(() => {
    let out = 0;
    let low = 0;
    for (const p of filtered) {
      const s = stockStatus(p);
      if (s === 'out') out++;
      else if (s === 'low') low++;
    }
    return { total: filtered.length, out, low };
  }, [filtered]);

  const setBusy = useCallback((id, on) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  /** Runs admin_add_stock for one product; returns true on success. */
  const changeStock = useCallback(
    async (product, qty, { silent = false } = {}) => {
      setBusy(product.id, true);
      try {
        await addStock(product.id, qty);
        if (!silent) toast.success(t('stockModal.updated'));
        return true;
      } catch (err) {
        toast.error(describeError(err, t));
        return false;
      } finally {
        setBusy(product.id, false);
      }
    },
    [addStock, setBusy, toast, t]
  );

  const step = useCallback(
    (product, delta) => {
      if (busyIds.has(product.id)) return;
      if (delta < 0 && (Number(product.stock) || 0) <= 0) return;
      changeStock(product, delta, { silent: true });
    },
    [busyIds, changeStock]
  );

  const openStock = useCallback((p) => setStockId(p.id), []);
  const stockProduct = stockId != null ? products.find((p) => p.id === stockId) : null;

  const handleRefresh = useCallback(async () => {
    const err = await reload();
    if (err && loaded) toast.error(describeError(err, t));
  }, [reload, loaded, toast, t]);

  const openEdit = useCallback((p) => setFormTarget(p.id), []);
  const openAdd = useCallback(() => setFormTarget('new'), []);
  const editProduct = typeof formTarget === 'number' ? products.find((p) => p.id === formTarget) : null;

  const saveProduct = useCallback(
    async (existing, payload) => {
      try {
        if (existing) {
          await updateProduct(existing.id, payload);
          toast.success(t('form.saved'));
        } else {
          await insertProduct(payload);
          toast.success(t('form.added'));
        }
        return true;
      } catch (err) {
        toast.error(describeError(err, t));
        return false;
      }
    },
    [insertProduct, updateProduct, toast, t]
  );

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-28">
      {/* Top bar */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-muted" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('products.search')}
              aria-label={t('products.search')}
              className="min-h-11 w-full rounded-xl border border-line bg-surface ps-9 pe-3 text-base shadow-soft outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
            />
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            aria-label={t('products.refresh')}
            title={t('products.refresh')}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line bg-surface text-lg shadow-soft transition hover:border-gold hover:text-gold disabled:opacity-50"
          >
            {loading && loaded ? (
              <Spinner className="size-4" />
            ) : (
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 11a8 8 0 1 0-2.3 5.7" />
                <path d="M20 4v7h-7" />
              </svg>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSaleOpen(true)}
            disabled={!loaded}
            className="hidden min-h-11 rounded-xl bg-gold px-4 font-semibold whitespace-nowrap text-on-gold shadow-soft transition hover:bg-gold-dark disabled:opacity-50 sm:block"
          >
            <span>{t('sale.open')}</span>
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="hidden min-h-11 rounded-xl border border-gold px-4 font-semibold whitespace-nowrap text-gold shadow-soft transition hover:bg-gold-soft sm:block"
          >
            <span>{t('products.add')}</span>
          </button>
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip active={gender === 'all'} onClick={() => setGender('all')}>
            {t('products.filter.all')}
          </Chip>
          {GENDERS.map((g) => (
            <Chip key={g} active={gender === g} onClick={() => setGender(g)}>
              {t(`gender.${g}`)}
            </Chip>
          ))}
          <span className="mx-1 w-px shrink-0 self-stretch bg-line" aria-hidden="true" />
          <Chip active={lowOnly} onClick={() => setLowOnly((v) => !v)}>
            {t('products.lowOnly')}
          </Chip>
          <Chip active={showHidden} onClick={() => setShowHidden((v) => !v)}>
            {t('products.showHidden')}
          </Chip>
        </div>

        {loaded && (
          <p className="text-sm text-muted">
            <span className="font-semibold text-ink">{t('products.summary.total', { n: summary.total })}</span>
            {' · '}
            <span className={summary.out ? 'text-danger' : ''}>{t('products.summary.out', { n: summary.out })}</span>
            {' · '}
            <span className={summary.low ? 'text-warn' : ''}>{t('products.summary.low', { n: summary.low })}</span>
          </p>
        )}
      </div>

      {/* List */}
      <div className="mt-4">
        {!loaded && loading && <Skeleton />}

        {!loaded && !loading && error && (
          <div className="rounded-2xl bg-surface p-6 text-center shadow-soft">
            <p className="font-semibold">{t('products.loadError')}</p>
            <p className="mt-1 text-sm text-danger">{describeError(error, t)}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-4 min-h-11 rounded-xl bg-gold px-6 font-semibold text-on-gold hover:bg-gold-dark"
            >
              {t('products.retry')}
            </button>
          </div>
        )}

        {loaded && filtered.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">
            {products.length === 0 ? t('products.emptyAll') : t('products.empty')}
          </div>
        )}

        {loaded && filtered.length > 0 && (
          <>
            <ul className="grid gap-3 md:hidden">
              {filtered.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  busy={busyIds.has(p.id)}
                  onEdit={openEdit}
                  onStep={step}
                  onStockModal={openStock}
                />
              ))}
            </ul>
            <div className="hidden md:block">
              <ProductTable
                products={filtered}
                busyIds={busyIds}
                onEdit={openEdit}
                onStep={step}
                onStockModal={openStock}
              />
            </div>
          </>
        )}
      </div>

      {stockProduct && (
        <StockModal
          key={stockProduct.id}
          product={stockProduct}
          onClose={() => setStockId(null)}
          onConfirm={(p, qty) => changeStock(p, qty)}
        />
      )}

      {formTarget === 'new' && (
        <ProductFormModal key="new" product={null} onClose={() => setFormTarget(null)} onSave={saveProduct} />
      )}
      {editProduct && (
        <ProductFormModal
          key={editProduct.id}
          product={editProduct}
          onClose={() => setFormTarget(null)}
          onSave={saveProduct}
        />
      )}

      {saleOpen && (
        <Suspense fallback={null}>
          <ShopSaleModal products={products} onClose={() => setSaleOpen(false)} onConfirm={confirmSale} />
        </Suspense>
      )}

      {/* Floating buttons on phones */}
      <div
        className="fixed inset-x-4 bottom-4 z-20 flex gap-2 sm:hidden"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <button
          type="button"
          onClick={() => setSaleOpen(true)}
          disabled={!loaded}
          className="min-h-12 flex-1 rounded-2xl bg-gold px-4 font-semibold text-on-gold shadow-lg transition hover:bg-gold-dark disabled:opacity-50"
        >
          <span>{t('sale.open')}</span>
        </button>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-12 rounded-2xl border border-gold bg-surface px-4 font-semibold text-gold shadow-lg transition hover:bg-gold-soft"
        >
          <span>{t('products.add')}</span>
        </button>
      </div>
    </main>
  );
}
