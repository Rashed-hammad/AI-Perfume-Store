import { useT } from '../i18n.js';
import Spinner from './Spinner.jsx';

const btn =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line bg-surface px-3 text-sm font-semibold transition hover:border-gold hover:text-gold disabled:pointer-events-none disabled:opacity-40';

export default function StockControls({ product, busy, onStep, onStockModal, onEdit, compact = false }) {
  const t = useT();
  const stock = Number(product.stock) || 0;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5" dir="ltr">
        <button
          type="button"
          aria-label={t('stock.minus')}
          disabled={busy || stock <= 0}
          onClick={() => onStep(product, -1)}
          className={btn}
        >
          −1
        </button>
        <span
          className="inline-flex min-w-10 justify-center text-base font-semibold tabular-nums"
          aria-live="polite"
          aria-label={`${t('stock.label')}: ${stock}`}
        >
          {busy ? <Spinner className="size-4 text-gold" /> : <span>{stock}</span>}
        </span>
        <button
          type="button"
          aria-label={t('stock.plus')}
          disabled={busy}
          onClick={() => onStep(product, 1)}
          className={btn}
        >
          +1
        </button>
      </div>
      <button type="button" disabled={busy} onClick={() => onStockModal(product)} className={btn}>
        {t('stock.more')}
      </button>
      {!compact && (
        <button
          type="button"
          onClick={() => onEdit(product)}
          className={`${btn} ms-auto border-transparent text-gold`}
        >
          {t('stock.edit')}
        </button>
      )}
    </div>
  );
}
