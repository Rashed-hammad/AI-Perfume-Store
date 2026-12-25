import { describeError } from './supabase.js';

/** Error text for a failed shop sale. */
export function shopSaleError(err, t, products) {
  const msg = String(err?.message || '');
  if (err?.code === 'PGRST202' || /admin_record_shop_sale/.test(msg)) return t('sale.setupMissing');
  if (err?.code === 'not_enough_stock') {
    const p = products.find((x) => x.id === err.productId);
    return t('sale.err.stock', { name: p?.name ?? `#${err.productId}`, n: err.stock ?? 0 });
  }
  if (err?.code === 'invalid_price') return t('sale.err.price');
  if (err?.code === 'invalid_qty') return t('stockModal.invalidQty');
  return describeError(err, t);
}
