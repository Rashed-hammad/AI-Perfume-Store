import { useMemo, useState } from 'react';
import { formatPrice, useT } from '../i18n.js';
import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';

const round2 = (n) => Math.round(n * 100) / 100;

export default function ShopSaleModal({ products, onClose, onConfirm }) {
  const t = useT();
  const [query, setQuery] = useState('');
  // lines: [{ id, qty, price: string }]
  const [lines, setLines] = useState([]);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => p.active && Number(p.stock) > 0)
      .filter((p) => !q || `${p.name ?? ''} ${p.brand ?? ''}`.toLowerCase().includes(q))
      .slice(0, q ? 20 : 8);
  }, [products, query]);

  const add = (p) => {
    setLines((ls) => {
      const found = ls.find((l) => l.id === p.id);
      if (found) {
        return ls.map((l) => (l.id === p.id ? { ...l, qty: Math.min(l.qty + 1, Number(p.stock)) } : l));
      }
      return [...ls, { id: p.id, qty: 1, price: String(Number(p.price) || 0) }];
    });
    setQuery('');
  };
  const setQty = (id, qty) =>
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, qty: Math.max(1, Math.min(qty, Number(byId.get(id)?.stock) || 1)) } : l)));
  const setPrice = (id, price) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, price } : l)));
  const remove = (id) => setLines((ls) => ls.filter((l) => l.id !== id));

  const priceOk = (s) => s.trim() !== '' && Number.isFinite(Number(s)) && Number(s) >= 0;
  const valid = lines.length > 0 && lines.every((l) => priceOk(l.price));
  const total = round2(lines.reduce((sum, l) => sum + (priceOk(l.price) ? l.qty * Number(l.price) : 0), 0));
  const count = lines.reduce((n, l) => n + l.qty, 0);

  async function confirm() {
    if (!valid || busy) return;
    setBusy(true);
    const ok = await onConfirm(
      lines.map((l) => ({ product_id: l.id, qty: l.qty, unit_price: round2(Number(l.price)) })),
      notes.trim()
    );
    if (!ok) setBusy(false); // on success the parent closes the modal
  }

  return (
    <Modal
      open
      title={t('sale.title')}
      onClose={onClose}
      busy={busy}
      footer={
        <button
          type="button"
          onClick={confirm}
          disabled={!valid || busy}
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-gold px-4 font-semibold text-on-gold shadow-soft hover:bg-gold-dark disabled:opacity-40"
        >
          {busy && <Spinner />}
          <span>{lines.length ? t('sale.confirm', { n: count, total: formatPrice(total) }) : t('sale.pickFirst')}</span>
        </button>
      }
    >
      <div className="space-y-4">
        {/* Picker */}
        <div>
          <label htmlFor="sale-search" className="mb-1 block text-sm font-medium text-muted">
            {t('sale.add')}
          </label>
          <input
            id="sale-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('products.search')}
            disabled={busy}
            className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 text-base outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
          />
          <ul className="mt-2 max-h-56 divide-y divide-line overflow-y-auto rounded-xl border border-line">
            {matches.length === 0 && <li className="px-3 py-4 text-center text-sm text-muted">{t('sale.noMatch')}</li>}
            {matches.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => add(p)}
                  disabled={busy}
                  className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-start hover:bg-bg"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {p.brand} · <span dir="ltr">{p.size_ml} ml</span> · {t('sale.inStock', { n: p.stock })}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-gold">
                    <span>{formatPrice(p.price)}</span> <span aria-hidden="true">+</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Cart */}
        {lines.length > 0 && (
          <ul className="space-y-2">
            {lines.map((l) => {
              const p = byId.get(l.id);
              const max = Number(p?.stock) || 1;
              const priceId = `sale-price-${l.id}`;
              return (
                <li key={l.id} className="rounded-xl bg-bg p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-semibold">{p?.name}</p>
                    <button
                      type="button"
                      onClick={() => remove(l.id)}
                      disabled={busy}
                      aria-label={t('sale.remove')}
                      className="-mt-2 -me-2 flex size-11 shrink-0 items-center justify-center rounded-full text-lg text-muted hover:text-danger"
                    >
                      <span>×</span>
                    </button>
                  </div>
                  <div className="mt-1 flex flex-wrap items-end gap-3">
                    <div className="flex items-center rounded-xl border border-line bg-surface" dir="ltr">
                      <button
                        type="button"
                        onClick={() => setQty(l.id, l.qty - 1)}
                        disabled={busy || l.qty <= 1}
                        aria-label={t('stock.minus')}
                        className="size-11 text-lg disabled:opacity-30"
                      >
                        <span>−</span>
                      </button>
                      <span className="w-8 text-center font-semibold tabular-nums">{l.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty(l.id, l.qty + 1)}
                        disabled={busy || l.qty >= max}
                        aria-label={t('stock.plus')}
                        className="size-11 text-lg disabled:opacity-30"
                      >
                        <span>+</span>
                      </button>
                    </div>
                    <div className="w-28">
                      <label htmlFor={priceId} className="mb-0.5 block text-xs text-muted">
                        {t('sale.unitPrice')}
                      </label>
                      <input
                        id={priceId}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        dir="ltr"
                        value={l.price}
                        onChange={(e) => setPrice(l.id, e.target.value)}
                        disabled={busy}
                        aria-invalid={!priceOk(l.price)}
                        className={`min-h-11 w-full rounded-xl border bg-surface px-2 text-start text-base outline-none focus:border-gold ${
                          priceOk(l.price) ? 'border-line' : 'border-danger'
                        }`}
                      />
                    </div>
                    <span className="ms-auto pb-2.5 text-sm font-semibold tabular-nums">
                      {priceOk(l.price) ? formatPrice(l.qty * Number(l.price)) : '—'}
                    </span>
                  </div>
                  {l.qty >= max && <p className="mt-1 text-xs text-warn">{t('sale.maxStock', { n: max })}</p>}
                </li>
              );
            })}
          </ul>
        )}

        {lines.length > 0 && (
          <>
            <div className="flex items-center justify-between rounded-xl bg-gold-soft px-4 py-3 font-semibold text-gold-dark">
              <span>{t('order.total')}</span>
              <span className="text-lg tabular-nums">{formatPrice(total)}</span>
            </div>
            <div>
              <label htmlFor="sale-notes" className="mb-1 block text-sm font-medium text-muted">
                {t('sale.notes')}
              </label>
              <input
                id="sale-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('sale.notesPlaceholder')}
                disabled={busy}
                className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 text-base outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
              />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
