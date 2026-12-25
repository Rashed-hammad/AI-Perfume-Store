import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

export function useSettings() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase.rpc('admin_get_store_settings');
      if (err) throw err;
      setSettings(data ?? {});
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

  /** Saves only the given fields; applies the row returned by the database. */
  const save = useCallback(async (fields) => {
    const { data, error: err } = await supabase.rpc('admin_update_store_settings', { p_fields: fields });
    if (err) throw err;
    if (!data || data.success !== true) {
      const e = new Error(data?.error || 'Save failed');
      e.code = data?.error;
      throw e;
    }
    setSettings(data.settings);
    return data.settings;
  }, []);

  return { settings, loading, error, reload: load, save };
}
