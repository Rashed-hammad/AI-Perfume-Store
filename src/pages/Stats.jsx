import { useCallback, useState } from 'react';
import { formatPrice, useT } from '../i18n.js';
import { describeError } from '../lib/supabase.js';
import { PERIODS, useStats } from '../hooks/useStats.js';
import { ORDER_FLOW } from '../lib/orders.js';
import { OrderStatusBadge } from '../components/OrderCard.jsx';
import Chip from '../components/Chip.jsx';
import Spinner from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';

const PERIOD_KEY = 'korkmaz_stats_period';

function initialPeriod() {
  try {
    const p = localStorage.getItem(PERIOD_KEY);
    if (PERIODS.includes(p)) return p;
  } catch {
    /* ignore */
  }
  return '30d';
}

function StatCard({ label, value, hint, accent }) {
  return (
    <div className={`rounded-2xl border p-4 shadow-soft ${accent ? 'border-gold bg-gold-soft' : 'border-line bg-surface'}`}>
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold tabular-nums sm:text-3xl ${accent ? 'text-gold-dark' : 'text-ink'}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function statsError(err, t) {
  const msg = String(err?.message || '');
  if (err?.code === 'PGRST202' || /admin_sales_summary/.test(msg)) return t('stats.setupMissing');
  return describeError(err, t);
}

export default function Stats({ onOpenOrders }) {
  const t = useT();
  const toast = useToast();
  const [period, setPeriodState] = useState(initialPeriod);
  const { stats, loading, error, reload } = useStats(period);

  const setPeriod = useCallback((p) => {
    setPeriodState(p);
    try {
      localStorage.setItem(PERIOD_KEY, p);
    } catch {
      /* ignore */
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    const err = await reload();
    if (err && stats) toast.error(statsError(err, t));
  }, [reload, stats, toast, t]);

  const s = stats ?? {};
  const best = Array.isArray(s.best_sellers) ? s.best_sellers : [];
  const topQty = Math.max(1, ...best.map((b) => Number(b.qty) || 0));
  const byStatus = s.by_status ?? {};
  // Shop sales are stored as 'delivered'; show them as their own "Sold in shop" count.
  const shopSold = Number(s.shop_orders) || 0;
  const statusCount = (st) =>
    st === 'sold' ? shopSold : st === 'delivered' ? Math.max(0, (byStatus.delivered ?? 0) - shopSold) : byStatus[st] ?? 0;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-16">
      <div className="flex items-center gap-2">
        <div className="-ms-4 flex flex-1 gap-2 overflow-x-auto ps-4 pb-1">
          {PERIODS.map((p) => (
            <Chip key={p} active={period === p} onClick={() => setPeriod(p)}>
              <span>{t(`stats.period.${p}`)}</span>
            </Chip>
          ))}
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading}
          aria-label={t('products.refresh')}
          title={t('products.refresh')}
          className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface shadow-soft transition hover:border-gold hover:text-gold disabled:opacity-50"
        >
          {loading && stats ? (
            <Spinner className="size-4" />
          ) : (
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 11a8 8 0 1 0-2.3 5.7" />
              <path d="M20 4v7h-7" />
            </svg>
          )}
        </button>
      </div>

      {!stats && loading && (
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-line bg-surface" />
          ))}
        </div>
      )}

      {!stats && !loading && error && (
        <div className="mt-4 rounded-2xl bg-surface p-6 text-center shadow-soft">
          <p className="font-semibold">{t('stats.loadError')}</p>
          <p className="mt-1 text-sm text-danger">{statsError(error, t)}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 min-h-11 rounded-xl bg-gold px-6 font-semibold text-on-gold hover:bg-gold-dark"
          >
            {t('products.retry')}
          </button>
        </div>
      )}

      {stats && (
        <div className={`mt-4 space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {Number(s.open_pending) > 0 && (
            <button
              type="button"
              onClick={onOpenOrders}
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl border border-warn/40 bg-warn-soft px-4 py-3 text-start text-warn"
            >
              <span className="font-semibold">{t('stats.pendingAlert', { n: s.open_pending })}</span>
              <span aria-hidden="true" className="rtl:rotate-180">→</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              accent
              label={t('stats.revenue')}
              value={formatPrice(s.revenue)}
              hint={
                s.shop_revenue == null
                  ? t('stats.revenueHint', { fees: formatPrice(s.delivery_fees) })
                  : t('stats.revenueSplit', { shop: formatPrice(s.shop_revenue), fees: formatPrice(s.delivery_fees) })
              }
            />
            <StatCard
              label={t('stats.orders')}
              value={s.orders ?? 0}
              hint={
                s.shop_orders == null
                  ? t('stats.ordersHint', { n: s.cancelled ?? 0 })
                  : t('stats.ordersSplit', { shop: s.shop_orders, n: s.cancelled ?? 0 })
              }
            />
            <StatCard label={t('stats.avgOrder')} value={formatPrice(s.avg_order)} />
            <StatCard label={t('stats.itemsSold')} value={s.items_sold ?? 0} />
          </div>

          <section>
            <h2 className="mb-2 text-sm font-semibold text-muted">{t('stats.byStatus')}</h2>
            <div className="flex flex-wrap gap-2">
              {[...ORDER_FLOW, 'sold', 'cancelled'].map((st) => (
                <div key={st} className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 ps-1 pe-3 text-sm">
                  <OrderStatusBadge status={st} />
                  <span className="font-semibold tabular-nums">{statusCount(st)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
            <h2 className="mb-3 font-semibold">{t('stats.bestSellers')}</h2>
            {best.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">{t('stats.noSales')}</p>
            ) : (
              <ol className="space-y-3">
                {best.map((b, i) => (
                  <li key={b.product_id ?? i}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate">
                        <span className="me-2 font-semibold text-gold">{i + 1}</span>
                        <span className="text-ink">{b.name ?? `#${b.product_id}`}</span>
                        {b.brand && <span className="text-muted"> · {b.brand}</span>}
                      </span>
                      <span className="shrink-0 tabular-nums text-muted">
                        {t('stats.sold', { n: b.qty })} · {formatPrice(b.revenue)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-bg">
                      <div className="h-full rounded-full bg-gold" style={{ width: `${(Number(b.qty) / topQty) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <p className="text-xs text-muted">{t('stats.note')}</p>
        </div>
      )}
    </main>
  );
}
