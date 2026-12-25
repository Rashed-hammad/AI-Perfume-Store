import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useT } from '../i18n.js';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const t = useT();
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((x) => x.id !== id)), []);

  const show = useCallback(
    (message, type = 'success') => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, message, type }]);
      setTimeout(() => dismiss(id), type === 'error' ? 5000 : 2800);
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({ success: (m) => show(m, 'success'), error: (m) => show(m, 'error') }),
    [show]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-16 z-50 flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:end-0 sm:bottom-0 sm:items-end"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        {toasts.map((x) => (
          <div
            key={x.id}
            role={x.type === 'error' ? 'alert' : 'status'}
            className={`animate-toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg ${
              x.type === 'error' ? 'border border-danger/40 bg-danger-soft text-danger' : 'border border-gold/40 bg-surface text-ink'
            }`}
          >
            <span aria-hidden="true">{x.type === 'error' ? '!' : '✓'}</span>
            <span className="flex-1">{x.message}</span>
            <button
              type="button"
              onClick={() => dismiss(x.id)}
              className="-my-1 -me-2 px-2 opacity-70 hover:opacity-100"
              aria-label={t('common.close')}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
