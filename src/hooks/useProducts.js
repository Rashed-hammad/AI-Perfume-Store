import { useCallback, useEffect, useState } from 'react';
import { supabase, PRODUCT_COLUMNS } from '../lib/supabase.js';

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.from('products').select(PRODUCT_COLUMNS).order('name');
      if (err) throw err;
      setProducts(data ?? []);
      setLoaded(true);
      return null;
    } catch (err) {
      setError(err);
      return err;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replaceRow = useCallback((row) => {
    setProducts((list) => {
      const exists = list.some((p) => p.id === row.id);
      const next = exists ? list.map((p) => (p.id === row.id ? row : p)) : [...list, row];
      return next.sort((a, b) => String(a.name).localeCompare(String(b.name)));
    });
  }, []);

  /** Calls admin_add_stock and applies the stock value returned by the database. */
  const addStock = useCallback(async (id, qty) => {
    const { data, error: err } = await supabase.rpc('admin_add_stock', { p_product_id: id, p_qty: qty });
    if (err) throw err;
    if (!data || data.success !== true) {
      throw new Error(data?.error || 'Stock update failed');
    }
    const newStock = Number(data.stock);
    setProducts((list) => list.map((p) => (p.id === id ? { ...p, stock: newStock } : p)));
    return newStock;
  }, []);

  /** Insert a new product (may include initial stock). Returns the saved row. */
  const insertProduct = useCallback(
    async (newProduct) => {
      const { data, error: err } = await supabase.from('products').insert(newProduct).select(PRODUCT_COLUMNS).single();
      if (err) throw err;
      replaceRow(data);
      return data;
    },
    [replaceRow]
  );

  /** Update editable columns. `stock` is always stripped – use addStock for that. */
  const updateProduct = useCallback(
    async (id, fields) => {
      const { stock, id: _id, updated_at, ...fieldsWithoutStock } = fields;
      const { data, error: err } = await supabase
        .from('products')
        .update(fieldsWithoutStock)
        .eq('id', id)
        .select(PRODUCT_COLUMNS)
        .single();
      if (err) throw err;
      replaceRow(data);
      return data;
    },
    [replaceRow]
  );

  /**
   * Records a sale made in the shop: items = [{ product_id, qty, unit_price }].
   * Applies the stock values returned by the database.
   */
  const recordShopSale = useCallback(async (items, notes) => {
    const { data, error: err } = await supabase.rpc('admin_record_shop_sale', {
      p_items: items,
      p_notes: notes || null,
    });
    if (err) throw err;
    if (!data || data.success !== true) {
      const e = new Error(data?.error || 'Sale failed');
      e.code = data?.error;
      e.productId = data?.product_id;
      e.stock = data?.stock;
      throw e;
    }
    const stocks = new Map((data.stocks ?? []).map((s) => [s.product_id, Number(s.stock)]));
    setProducts((list) => list.map((p) => (stocks.has(p.id) ? { ...p, stock: stocks.get(p.id) } : p)));
    return data;
  }, []);

  return { products, loading, loaded, error, reload: load, addStock, insertProduct, updateProduct, recordShopSale };
}
