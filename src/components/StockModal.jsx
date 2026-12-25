import { useState } from 'react';
import { useT } from '../i18n.js';
import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';

export default function StockModal({ product, onClose, onConfirm }) {
  const t = useT();
  const [mode, setMode] = useState('add');
  const [qtyText, setQtyText] = useState('');
  const [busy, setBusy] = useState(false);

  const current = Number(product?.stock) || 0;
  const qty = /^\d+$/.test(qtyText.trim()) ? parseInt(qtyText.trim(), 10) : NaN;
  const validQty = Number.isInteger(qty) && qty > 0;
  const tooMany = mode === 'remove' && validQty && qty > current;
  const next = validQty ? (mode === 'add' ? current + qty : current - qty) : current;
  const canSubmit = validQty && !tooMany && !busy;

  async function submit(e) {
    e?.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    const ok = await onConfirm(product, mode === 'add' ? qty : -qty);
    setBusy(false);
    if (ok) onClose();
  }

  const segBtn = (m, label) => (
    <button
      type="button"
      onClick={() => setMode(m)}
      aria-pressed={mode === m}
      disabled={busy || (m === 'remove' && current === 0)}
      className={`min-h-11 flex-1 rounded-lg text-sm font-semibold transition disabled:opacity-40 ${
        mode === m ? 'bg-surface text-ink shadow-soft' : 'text-muted hover:text-ink'
      }`}
    >
      {label}
    </button>
  );

  return (
    <Modal
      open={Boolean(product)}
      title={t('stockModal.title')}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="min-h-11 flex-1 rounded-xl border border-line px-4 font-semibold hover:bg-bg disabled:opacity-50"
          >
            {t('form.cancel')}
          </button>
          <button
            type="submit"
            form="stock-form"
            disabled={!canSubmit}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gold px-4 font-semibold text-on-gold shadow-soft hover:bg-gold-dark disabled:opacity-50"
          >
            {busy && <Spinner />}
            <span>{t('stockModal.confirm')}</span>
          </button>
        </>
      }
    >
      {product && (
        <form id="stock-form" onSubmit={submit} noValidate className="space-y-4">
          <div>
            <p className="font-semibold">{product.name}</p>
            <p className="text-sm text-muted">{product.brand}</p>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-bg px-4 py-3">
            <span className="text-sm text-muted">{t('stockModal.current')}</span>
            <span className="text-xl font-semibold tabular-nums">{current}</span>
          </div>
          <div className="flex gap-1 rounded-xl bg-bg p-1">
            {segBtn('add', t('stockModal.add'))}
            {segBtn('remove', t('stockModal.remove'))}
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-muted">{t('stockModal.qty')}</span>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              dir="ltr"
              value={qtyText}
              onChange={(e) => setQtyText(e.target.value)}
              disabled={busy}
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-start text-lg outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
            />
          </label>
          {qtyText !== '' && !validQty && <p className="text-sm text-danger">{t('stockModal.invalidQty')}</p>}
          {tooMany && <p className="text-sm text-danger">{t('stockModal.tooMany')}</p>}
          <p
            className={`rounded-xl px-4 py-3 text-center font-semibold tabular-nums ${
              validQty && !tooMany ? 'bg-gold-soft text-gold-dark' : 'bg-bg text-muted'
            }`}
          >
            {t('stockModal.preview', { from: current, to: validQty && !tooMany ? next : '—' })}
          </p>
        </form>
      )}
    </Modal>
  );
}
