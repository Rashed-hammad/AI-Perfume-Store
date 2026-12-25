import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

export function useOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.rpc('admin_list_orders', { p_limit: 300 });
      if (err) throw err;
      setOrders(Array.isArray(data) ? data : []);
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

  /** Calls admin_set_order_status and applies the status returned by the database. */
  const setStatus = useCallback(async (id, status) => {
    const { data, error: err } = await supabase.rpc('admin_set_order_status', {
      p_order_id: id,
      p_status: status,
    });
    if (err) throw err;
    if (!data || data.success !== true) {
      // Keep the list honest if the bot cancelled the order meanwhile.
      if (data?.status) setOrders((list) => list.map((o) => (o.id === id ? { ...o, status: data.status } : o)));
      const e = new Error(data?.error || 'Status update failed');
      e.code = data?.error;
      throw e;
    }
    setOrders((list) =>
      list.map((o) => (o.id === id ? { ...o, status: data.status, updated_at: data.updated_at } : o))
    );
    return data.status;
  }, []);

  return { orders, loading, loaded, error, reload: load, setStatus };
}
