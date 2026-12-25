import { useMemo, useState } from 'react';
import { formatPrice, useT } from '../i18n.js';
import { describeError } from '../lib/supabase.js';
import { useSettings } from '../hooks/useSettings.js';
import Spinner from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';

// Store info the bot reads with get_store_info. `area` = multi-line.
const INFO_FIELDS = [
  { key: 'store_name' },
  { key: 'address' },
  { key: 'maps_url', ltr: true },
  { key: 'opening_hours' },
  { key: 'contact_phone', ltr: true, inputMode: 'tel' },
  { key: 'instagram', ltr: true },
  { key: 'payment_methods' },
  { key: 'delivery_time' },
  { key: 'return_policy', area: true },
  { key: 'extra_info', area: true },
];
const ALL_KEYS = ['delivery_fee', ...INFO_FIELDS.map((f) => f.key)];

const inputCls =
  'w-full rounded-xl border border-line bg-bg px-3 text-base text-ink outline-none focus:border-gold focus:ring-2 focus:ring-gold/20';

function toForm(s) {
  const f = {};
  for (const k of ALL_KEYS) f[k] = s?.[k] == null ? '' : String(s[k]);
  if (f.delivery_fee !== '') f.delivery_fee = String(Number(f.delivery_fee));
  return f;
}

function settingsError(err, t) {
  const msg = String(err?.message || '');
  if (err?.code === 'PGRST202' || /admin_(get|update)_store_settings/.test(msg)) return t('settings.setupMissing');
  if (err?.code === 'invalid_delivery_fee') return t('settings.invalidFee');
  return describeError(err, t);
}

function SettingsForm({ settings, onSave }) {
  const t = useT();
  const toast = useToast();
  const initial = useMemo(() => toForm(settings), [settings]);
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);

  const changed = ALL_KEYS.filter((k) => form[k].trim() !== initial[k].trim());
  const fee = Number(form.delivery_fee);
  const feeValid = form.delivery_fee.trim() !== '' && Number.isFinite(fee) && fee >= 0 && fee <= 1000;
  const nameValid = form.store_name.trim() !== '';

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (!changed.length || busy) return;
    if (!feeValid || !nameValid) {
      toast.error(t('form.fixErrors'));
      return;
    }
    const fields = {};
    for (const k of changed) fields[k] = k === 'delivery_fee' ? fee : form[k].trim();
    setBusy(true);
    try {
      await onSave(fields); // parent re-keys this form with the saved row
      toast.success(t('settings.saved'));
    } catch (err) {
      toast.error(settingsError(err, t));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <section className="rounded-2xl border border-gold bg-gold-soft p-4 shadow-soft">
        <label htmlFor="set-delivery_fee" className="block font-semibold text-ink">
          {t('settings.delivery_fee')}
        </label>
        <p className="mt-0.5 text-sm text-muted">{t('settings.feeHelp')}</p>
        <div className="relative mt-3 max-w-48">
          <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-muted" aria-hidden="true">
            $
          </span>
          <input
            id="set-delivery_fee"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            dir="ltr"
            value={form.delivery_fee}
            onChange={set('delivery_fee')}
            disabled={busy}
            aria-invalid={!feeValid}
            className={`${inputCls} min-h-12 ps-7 text-start text-xl font-semibold ${feeValid ? '' : 'border-danger'}`}
          />
        </div>
        {!feeValid && <p className="mt-1 text-sm text-danger">{t('valid.nonNegative')}</p>}
        {feeValid && initial.delivery_fee !== '' && fee !== Number(initial.delivery_fee) && (
          <p className="mt-2 text-sm font-medium text-gold-dark">
            {t('settings.feeChange', { from: formatPrice(initial.delivery_fee), to: formatPrice(fee) })}
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-surface p-4 shadow-soft">
        <h2 className="font-semibold">{t('settings.storeInfo')}</h2>
        <p className="mt-0.5 mb-4 text-sm text-muted">{t('settings.storeInfoHelp')}</p>
        <div className="grid gap-4 md:grid-cols-2">
          {INFO_FIELDS.map((f) => {
            const id = `set-${f.key}`;
            const invalid = f.key === 'store_name' && !nameValid;
            return (
              <div key={f.key} className={f.area ? 'md:col-span-2' : ''}>
                <label htmlFor={id} className="mb-1 block text-sm font-medium text-muted">
                  {t(`settings.${f.key}`)}
                </label>
                {f.area ? (
                  <textarea
                    id={id}
                    rows={3}
                    value={form[f.key]}
                    onChange={set(f.key)}
                    disabled={busy}
                    className={`${inputCls} py-2`}
                  />
                ) : (
                  <input
                    id={id}
                    type="text"
                    dir={f.ltr ? 'ltr' : undefined}
                    inputMode={f.inputMode}
                    value={form[f.key]}
                    onChange={set(f.key)}
                    disabled={busy}
                    aria-invalid={invalid}
                    className={`${inputCls} min-h-11 ${f.ltr ? 'text-start' : ''} ${invalid ? 'border-danger' : ''}`}
                  />
                )}
                {invalid && <p className="mt-1 text-sm text-danger">{t('valid.required')}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <div
        className="sticky bottom-0 -mx-4 flex gap-2 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          onClick={() => setForm(initial)}
          disabled={busy || !changed.length}
          className="min-h-11 rounded-xl border border-line px-4 font-semibold text-ink hover:bg-surface disabled:opacity-40"
        >
          <span>{t('settings.reset')}</span>
        </button>
        <button
          type="submit"
          disabled={busy || !changed.length}
          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gold px-4 font-semibold text-on-gold shadow-soft hover:bg-gold-dark disabled:opacity-40"
        >
          {busy && <Spinner />}
          <span>{changed.length ? t('settings.saveN', { n: changed.length }) : t('settings.noChanges')}</span>
        </button>
      </div>
    </form>
  );
}

export default function Settings() {
  const t = useT();
  const { settings, loading, error, reload, save } = useSettings();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4">
      {!settings && loading && (
        <div className="space-y-4" aria-hidden="true">
          <div className="h-36 animate-pulse rounded-2xl border border-line bg-surface" />
          <div className="h-96 animate-pulse rounded-2xl border border-line bg-surface" />
        </div>
      )}

      {!settings && !loading && error && (
        <div className="rounded-2xl bg-surface p-6 text-center shadow-soft">
          <p className="font-semibold">{t('settings.loadError')}</p>
          <p className="mt-1 text-sm text-danger">{settingsError(error, t)}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-4 min-h-11 rounded-xl bg-gold px-6 font-semibold text-on-gold hover:bg-gold-dark"
          >
            {t('products.retry')}
          </button>
        </div>
      )}

      {settings && <SettingsForm key={JSON.stringify(settings)} settings={settings} onSave={save} />}
    </main>
  );
}
