import { useCallback, useMemo, useState } from 'react';
import { useT } from '../i18n.js';
import { describeError } from '../lib/supabase.js';
import { ORDER_FILTERS, itemInfo, searchText } from '../lib/orders.js';
import Modal from '../components/Modal.jsx';
import { useOrders } from '../hooks/useOrders.js';
import OrderCard from '../components/OrderCard.jsx';
import Chip from '../components/Chip.jsx';
import Spinner from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';

function Skeleton() {
  return (
    <ul className="grid gap-3 md:grid-cols-2" aria-hidden="true">
      {Array.from({ length: 4 }, (_, i) => (
        <li key={i} className="animate-pulse rounded-2xl border border-line bg-surface p-4 shadow-soft">
          <div className="flex justify-between gap-3">
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/2 rounded bg-line" />
              <div className="h-3 w-1/3 rounded bg-line" />
            </div>
            <div className="h-5 w-16 rounded-full bg-line" />
          </div>
          <div className="mt-4 h-3 w-2/3 rounded bg-line" />
          <div className="mt-2 h-3 w-1/2 rounded bg-line" />
          <div className="mt-4 h-11 rounded-xl bg-line/60" />
        </li>
      ))}
    </ul>
  );
}

/** Error text for the Orders page, incl. the "SQL not run yet" case. */
function orderError(err, t) {
  const msg = String(err?.message || '');
  if (err?.code === 'PGRST202' || /admin_list_orders|admin_set_order_status/.test(msg)) return t('orders.setupMissing');
  if (err?.code === 'order_cancelled') return t('orders.err.cancelled');
  if (err?.code === 'order_not_found') return t('orders.err.notFound');
  if (err?.code === 'cannot_cancel_delivered') return t('orders.err.delivered');
  // The page offers a status the database function doesn't know → old SQL still installed.
  if (err?.code === 'invalid_status' || err?.code === 'shop_sale') return t('orders.err.outdatedSql');
  return describeError(err, t);
}

export default function Orders() {
  const t = useT();
  const toast = useToast();
  const { orders, loading, loaded, error, reload, setStatus } = useOrders();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [busyIds, setBusyIds] = useState(() => new Set());

  const counts = useMemo(() => {
    const c = { all: orders.length, pending: 0, shipped: 0, delivered: 0, cancelled: 0, shop: 0 };
    for (const o of orders) {
      if (o.status in c) c[o.status]++;
      if (o.channel === 'shop') c.shop++;
    }
    return c;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    return orders.filter((o) => {
      if (filter === 'shop' ? o.channel !== 'shop' : filter !== 'all' && o.status !== filter) return false;
      if (q && !searchText(o).includes(q)) return false;
      return true;
    });
  }, [orders, query, filter]);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const applyStatus = useCallback(
    async (order, status) => {
      setBusyIds((s) => new Set(s).add(order.id));
      try {
        const saved = await setStatus(order.id, status);
        toast.success(
          saved === 'cancelled'
            ? t('orders.cancelled', { n: order.id })
            : t('orders.updated', { n: order.id, status: t(`order.status.${saved}`) })
        );
        return true;
      } catch (err) {
        toast.error(orderError(err, t));
        return false;
      } finally {
        setBusyIds((s) => {
          const next = new Set(s);
          next.delete(order.id);
          return next;
        });
      }
    },
    [setStatus, toast, t]
  );

  const changeStatus = useCallback(
    (order, status) => {
      if (status === order.status || busyIds.has(order.id)) return;
      if (status === 'cancelled') {
        setCancelTarget(order); // ask first – cancelling is final
        return;
      }
      applyStatus(order, status);
    },
    [busyIds, applyStatus]
  );

  const confirmCancel = useCallback(async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    await applyStatus(cancelTarget, 'cancelled');
    setCancelling(false);
    setCancelTarget(null);
  }, [cancelTarget, applyStatus]);

  const handleRefresh = useCallback(async () => {
    const err = await reload();
    if (err && loaded) toast.error(orderError(err, t));
  }, [reload, loaded, toast, t]);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-16">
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
              id="orders-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('orders.search')}
              aria-label={t('orders.search')}
              className="min-h-11 w-full rounded-xl border border-line bg-surface ps-9 pe-3 text-base shadow-soft outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
            />
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            aria-label={t('products.refresh')}
            title={t('products.refresh')}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line bg-surface shadow-soft transition hover:border-gold hover:text-gold disabled:opacity-50"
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
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {ORDER_FILTERS.map((f) => (
            <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
              <span>{f === 'all' ? t('products.filter.all') : f === 'shop' ? t('order.shopSales') : t(`order.status.${f}`)}</span>
              {loaded && <span className="ms-1.5 opacity-70">{counts[f]}</span>}
            </Chip>
          ))}
        </div>

        {loaded && (
          <p className="text-sm text-muted">
            <span className="font-semibold text-ink">{t('orders.summary.total', { n: counts.all })}</span>
            {' · '}
            <span className={counts.pending ? 'text-warn' : ''}>{t('orders.summary.pending', { n: counts.pending })}</span>
            {' · '}
            {t('orders.summary.shipped', { n: counts.shipped })}
          </p>
        )}
      </div>

      <div className="mt-4">
        {!loaded && loading && <Skeleton />}

        {!loaded && !loading && error && (
          <div className="rounded-2xl bg-surface p-6 text-center shadow-soft">
            <p className="font-semibold">{t('orders.loadError')}</p>
            <p className="mt-1 text-sm text-danger">{orderError(error, t)}</p>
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
            {orders.length === 0 ? t('orders.emptyAll') : t('orders.empty')}
          </div>
        )}

        {loaded && filtered.length > 0 && (
          <ul className="grid items-start gap-3 md:grid-cols-2">
            {filtered.map((o) => (
              <OrderCard key={o.id} order={o} busy={busyIds.has(o.id)} onStatus={changeStatus} />
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={Boolean(cancelTarget)}
        title={cancelTarget ? t(cancelTarget.channel === 'shop' ? 'orders.cancelSaleTitle' : 'orders.cancelTitle', { n: cancelTarget.id }) : ''}
        onClose={() => setCancelTarget(null)}
        busy={cancelling}
        footer={
          <>
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
              className="min-h-11 flex-1 rounded-xl border border-line px-4 font-semibold text-ink hover:bg-bg disabled:opacity-50"
            >
              {t('orders.keepOrder')}
            </button>
            <button
              type="button"
              onClick={confirmCancel}
              disabled={cancelling}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-danger px-4 font-semibold text-bg hover:opacity-90 disabled:opacity-60"
            >
              {cancelling && <Spinner className="size-4" />}
              <span>{t('orders.confirmCancel')}</span>
            </button>
          </>
        }
      >
        {cancelTarget && (
          <div className="space-y-3 text-sm">
            <p className="text-ink">{t('orders.cancelBody')}</p>
            <ul className="space-y-1 rounded-xl bg-bg px-4 py-3">
              {(cancelTarget.items ?? []).map((it, i) => {
                const info = itemInfo(it);
                return (
                  <li key={i}>
                    <span className="font-semibold text-gold">+{info.qty}</span> {info.name}
                  </li>
                );
              })}
            </ul>
            <p className="text-muted">{t(cancelTarget.channel === 'shop' ? 'orders.cancelSaleNoUndo' : 'orders.cancelNoUndo')}</p>
          </div>
        )}
      </Modal>
    </main>
  );
}
