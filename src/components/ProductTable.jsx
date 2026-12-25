import { formatPrice, useT } from '../i18n.js';
import { GenderBadge, HiddenBadge, PromoTag, StatusBadge } from './Badges.jsx';
import StockControls from './StockControls.jsx';

export default function ProductTable({ products, busyIds, onEdit, onStep, onStockModal }) {
  const t = useT();
  const th = 'px-4 py-3 text-start text-xs font-semibold uppercase tracking-wider text-muted';
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-soft">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-bg">
          <tr>
            <th className={th}>{t('col.name')}</th>
            <th className={th}>{t('col.gender')}</th>
            <th className={th}>{t('col.size')}</th>
            <th className={th}>{t('col.price')}</th>
            <th className={th}>{t('col.status')}</th>
            <th className={th}>{t('col.stock')}</th>
            <th className={th}>
              <span className="sr-only">{t('col.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr
              key={p.id}
              className={`border-t border-line transition hover:bg-bg/60 ${p.active ? '' : 'opacity-60 grayscale'}`}
            >
              <td className="px-4 py-3">
                <button type="button" onClick={() => onEdit(p)} className="block text-start">
                  <span className="block font-semibold hover:text-gold">{p.name}</span>
                  <span className="block text-muted">{p.brand}</span>
                </button>
                {p.promo && (
                  <div className="mt-1">
                    <PromoTag promo={p.promo} />
                  </div>
                )}
              </td>
              <td className="px-4 py-3">
                <GenderBadge gender={p.gender} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-muted">
                <span dir="ltr">{p.size_ml} ml</span>
              </td>
              <td className="px-4 py-3 whitespace-nowrap font-semibold">
                <span dir="ltr">{formatPrice(p.price)}</span>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-col items-start gap-1">
                  <StatusBadge product={p} />
                  {!p.active && <HiddenBadge />}
                </div>
              </td>
              <td className="px-4 py-3">
                <StockControls
                  product={p}
                  busy={busyIds.has(p.id)}
                  onStep={onStep}
                  onStockModal={onStockModal}
                  onEdit={onEdit}
                  compact
                />
              </td>
              <td className="px-4 py-3 text-end">
                <button
                  type="button"
                  onClick={() => onEdit(p)}
                  className="min-h-11 rounded-xl px-3 font-semibold text-gold hover:bg-gold-soft"
                >
                  {t('stock.edit')}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
