import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isConfigured = Boolean(url && anonKey);

// Browser client – uses the anon / publishable key only.
export const supabase = isConfigured ? createClient(url, anonKey) : null;

export const PRODUCT_COLUMNS =
  'id,name,brand,gender,scent_family,notes,season,size_ml,price,stock,low_stock_threshold,promo,active,updated_at';

/** Map a Supabase / network error to an i18n key or a raw message. */
export function describeError(error, t) {
  if (!error) return '';
  if (error.code === '42501') return t('errors.permission');
  const msg = String(error.message || error);
  if (
    error.name === 'TypeError' ||
    error.name === 'AuthRetryableFetchError' ||
    /failed to fetch|network|load failed|fetch failed/i.test(msg)
  ) {
    return t('errors.network');
  }
  return msg;
}
