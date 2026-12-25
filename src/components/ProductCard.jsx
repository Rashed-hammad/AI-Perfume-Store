import { formatPrice } from '../i18n.js';
import { GenderBadge, HiddenBadge, PromoTag, StatusBadge } from './Badges.jsx';
import StockControls from './StockControls.jsx';

export default function ProductCard({ product, busy, onEdit, onStep, onStockModal }) {
  const p = product;
  return (
    <li
      className={`rounded-2xl border border-line bg-surface p-4 shadow-soft transition ${p.active ? '' : 'opacity-60 grayscale'}`}
    >
      <button type="button" onClick={() => onEdit(p)} className="block w-full text-start">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-semibold">{p.name}</p>
            <p className="truncate text-sm text-muted">{p.brand}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <StatusBadge product={p} />
            {!p.active && <HiddenBadge />}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <GenderBadge gender={p.gender} />
          <span className="text-muted" dir="ltr">{p.size_ml} ml</span>
          <span className="font-semibold text-ink" dir="ltr">{formatPrice(p.price)}</span>
        </div>
        {p.promo && (
          <div className="mt-2">
            <PromoTag promo={p.promo} />
          </div>
        )}
      </button>
      <div className="mt-4 border-t border-line pt-3">
        <StockControls product={p} busy={busy} onStep={onStep} onStockModal={onStockModal} onEdit={onEdit} />
      </div>
    </li>
  );
}
