/** 'out' | 'low' | 'in' */
export function stockStatus(p) {
  const stock = Number(p.stock) || 0;
  if (stock <= 0) return 'out';
  if (stock <= Number(p.low_stock_threshold ?? 0)) return 'low';
  return 'in';
}
