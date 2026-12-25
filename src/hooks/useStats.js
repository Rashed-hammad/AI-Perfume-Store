import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';

export const PERIODS = ['today', '7d', '30d', 'all'];

/** Start of the period in the owner's local time (null = all time). */
function periodStart(period) {
  if (period === 'all') return null;
  const days = period === 'today' ? 1 : period === '7d' ? 7 : 30;
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (days - 1));
  return d.toISOString();
}

export function useStats(period) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const lastReq = useRef(0);

  const load = useCallback(async () => {
    const req = ++lastReq.current; // ignore answers for a period the owner already left
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.rpc('admin_sales_summary', {
        p_from: periodStart(period),
        p_to: null,
      });
      if (err) throw err;
      if (req === lastReq.current) setStats(data);
      return null;
    } catch (err) {
      if (req === lastReq.current) setError(err);
      return err;
    } finally {
      if (req === lastReq.current) setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    load();
  }, [load]);

  return { stats, loading, error, reload: load };
}
