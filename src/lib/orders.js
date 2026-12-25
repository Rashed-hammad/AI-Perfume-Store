/** Statuses the owner can pick. 'cancelled' is set only by the bot (cancel_order). */
export const ORDER_FLOW = ['pending', 'shipped', 'delivered'];
export const ORDER_FILTERS = ['all', 'pending', 'shipped', 'delivered', 'sold', 'cancelled'];

/**
 * Status as the owner sees it. A shop sale is stored as 'delivered' (a completed sale,
 * so the bot, cancel rules and stats keep working) but is shown as 'sold' (Sold in shop).
 */
export function displayStatus(order) {
  return order.channel === 'shop' && order.status === 'delivered' ? 'sold' : order.status;
}

const first = (obj, keys) => {
  if (!obj) return undefined;
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return undefined;
};

export function customerName(order) {
  return first(order.customer, ['name', 'full_name', 'customer_name', 'first_name']);
}

export function customerPhone(order) {
  return first(order.customer, ['phone', 'phone_number', 'mobile']);
}

/** Normalise an order_items row whatever its column names are. */
export function itemInfo(item) {
  const qty = Number(first(item, ['quantity', 'qty'])) || 1;
  const unit = Number(first(item, ['unit_price', 'price']));
  const lineRaw = Number(first(item, ['line_total', 'total', 'subtotal']));
  const line = Number.isFinite(lineRaw) ? lineRaw : Number.isFinite(unit) ? unit * qty : NaN;
  const name = first(item, ['product_name', 'name']) ?? `#${first(item, ['product_id']) ?? '?'}`;
  return { qty, name, brand: item.product_brand, size: item.product_size_ml, line };
}

export function isPickup(order) {
  return !order.address && !order.area && !(Number(order.delivery_fee) > 0);
}

/** Text used by the search box. */
export function searchText(order) {
  return [order.id, customerName(order), customerPhone(order), order.area, order.address]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function formatDate(value, lang) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(lang === 'ar' ? 'ar-LB-u-nu-latn' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
