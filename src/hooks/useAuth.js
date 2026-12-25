import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

/**
 * status: 'loading' | 'signedOut' | 'checking' | 'admin' | 'notAdmin' | 'error'
 */
export function useAuth() {
  const [session, setSession] = useState(undefined);
  const [adminState, setAdminState] = useState({ userId: null, status: 'idle', error: null });
  const [checkNonce, setCheckNonce] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setSession(data.session ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next ?? null);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setAdminState({ userId, status: 'error', error });
        else setAdminState({ userId, status: data ? 'admin' : 'notAdmin', error: null });
      })
      .catch((error) => {
        if (!cancelled) setAdminState({ userId, status: 'error', error });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, checkNonce]);

  const signIn = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const retryAdminCheck = useCallback(() => {
    setAdminState((s) => ({ ...s, status: 'idle' }));
    setCheckNonce((n) => n + 1);
  }, []);

  let status;
  if (session === undefined) status = 'loading';
  else if (!session) status = 'signedOut';
  else if (adminState.userId !== userId || adminState.status === 'idle') status = 'checking';
  else status = adminState.status;

  return { session, status, adminError: adminState.error, signIn, signOut, retryAdminCheck };
}
