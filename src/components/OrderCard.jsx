import { formatPrice, useLanguage } from '../i18n.js';
import { ORDER_FLOW, customerName, customerPhone, displayStatus, formatDate, isPickup, itemInfo } from '../lib/orders.js';
import Spinner from './Spinner.jsx';

const pill = 'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold';
const STATUS_CLS = {
  pending: 'bg-warn-soft text-warn',
  shipped: 'bg-gold-soft text-gold-dark',
  delivered: 'bg-ok-soft text-ok',
  sold: 'bg-gold text-on-gold',
  cancelled: 'bg-danger-soft text-danger',
};

export function OrderStatusBadge({ status }) {
  const { t } = useLanguage();
  return <span className={`${pill} ${STATUS_CLS[status] ?? 'border border-line text-muted'}`}>{t(`order.status.${status}`)}</span>;
}

export default function OrderCard({ order, busy, onStatus }) {
  const { t, lang } = useLanguage();
  const name = customerName(order);
  const phone = customerPhone(order);
  const items = Array.isArray(order.items) ? order.items : [];
  const cancelled = order.status === 'cancelled';
  const shop = order.channel === 'shop';
  const known = ORDER_FLOW.includes(order.status);
  // Delivered orders can't be cancelled (that would be a return).
  const options = order.status === 'delivered' ? ORDER_FLOW : [...ORDER_FLOW, 'cancelled'];
  const selectId = `order-status-${order.id}`;

  return (
    <li className={`rounded-2xl border border-line bg-surface p-4 shadow-soft ${cancelled ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-ink">
            {t('order.number', { n: order.id })}
            <span className="ms-2 text-sm font-normal text-muted">{formatDate(order.created_at, lang)}</span>
          </p>
          <p className="mt-0.5 truncate text-sm text-ink">
            {name && <span className="me-2">{name}</span>}
            {phone && (
              <a href={`tel:${phone}`} dir="ltr" className="text-gold hover:underline">
                {phone}
              </a>
            )}
            {shop && cancelled && (
              <span className="me-2 inline-flex items-center rounded-full border border-gold/50 px-2 py-0.5 text-xs font-semibold text-gold">
                {t('order.shopSale')}
              </span>
            )}
            {!name && !phone && !shop && <span className="text-muted">{t('order.noCustomer')}</span>}
          </p>
        </div>
        <OrderStatusBadge status={displayStatus(order)} />
      </div>

      {items.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
          {items.map((it, i) => {
            const info = itemInfo(it);
            return (
              <li key={i} className="flex justify-between gap-3">
                <span className="min-w-0">
                  <span className="font-semibold text-gold">{info.qty}×</span> {info.name}
                  {info.size ? <span className="text-muted"> · {info.size}ml</span> : null}
                </span>
                <span className="shrink-0 tabular-nums text-muted">{formatPrice(info.line)}</span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
        <div className="flex justify-between gap-3 text-muted">
          <span>{t('order.subtotal')}</span>
          <span className="tabular-nums">{formatPrice(order.subtotal)}</span>
        </div>
        {!shop && (
          <div className="flex justify-between gap-3 text-muted">
            <span>{t('order.delivery')}</span>
            <span className="tabular-nums">{formatPrice(order.delivery_fee)}</span>
          </div>
        )}
        <div className="flex justify-between gap-3 font-semibold text-ink">
          <span>{t('order.total')}</span>
          <span className="tabular-nums">{formatPrice(order.total)}</span>
        </div>
      </div>

      <p className="mt-3 text-sm text-muted">
        {shop ? (
          t('order.soldInShop')
        ) : isPickup(order) ? (
          t('order.pickup')
        ) : (
          <>
            <span className="text-ink">{t('order.deliverTo')}</span> {[order.area, order.address].filter(Boolean).join(' – ')}
          </>
        )}
      </p>
      {order.notes && <p className="mt-1 text-sm text-muted">“{order.notes}”</p>}

      <div className="mt-4">
        {cancelled ? (
          <p className="text-sm text-muted">{t('order.cancelledFinal')}</p>
        ) : shop ? (
          <button
            type="button"
            onClick={() => onStatus(order, 'cancelled')}
            disabled={busy}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-danger/50 px-4 text-sm font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"
          >
            {busy && <Spinner className="size-4" />}
            <span>{t('order.cancelSale')}</span>
          </button>
        ) : (
          <>
            <label htmlFor={selectId} className="mb-1 block text-xs font-medium text-muted">
              {t('order.changeStatus')}
            </label>
            <div className="relative">
              <select
                id={selectId}
                value={order.status}
                disabled={busy}
                onChange={(e) => onStatus(order, e.target.value)}
                className="min-h-11 w-full appearance-none rounded-xl border border-line bg-bg ps-3 pe-10 text-base text-ink outline-none focus:border-gold focus:ring-2 focus:ring-gold/20 disabled:opacity-60"
              >
                {!known && <option value={order.status}>{t(`order.status.${order.status}`)}</option>}
                {options.map((s) => (
                  <option key={s} value={s}>
                    {t(`order.status.${s}`)}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-muted" aria-hidden="true">
                {busy ? <Spinner className="size-4" /> : <span>▾</span>}
              </span>
            </div>
          </>
        )}
      </div>
    </li>
  );
}
