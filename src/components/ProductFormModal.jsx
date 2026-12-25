import { useState } from 'react';
import { GENDERS, SCENT_FAMILIES, useT } from '../i18n.js';
import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';

const OTHER = '__other__';

function toForm(p) {
  if (!p) {
    return {
      name: '', brand: '', gender: '', scentSelect: '', scentOther: '', notes: '', season: '',
      size_ml: '', price: '', low_stock_threshold: '3', promo: '', active: true, stock: '0',
    };
  }
  const sf = (p.scent_family ?? '').trim();
  const known = SCENT_FAMILIES.includes(sf.toLowerCase());
  return {
    name: p.name ?? '',
    brand: p.brand ?? '',
    gender: p.gender ?? '',
    scentSelect: sf === '' ? '' : known ? sf.toLowerCase() : OTHER,
    scentOther: known ? '' : sf,
    notes: p.notes ?? '',
    season: p.season ?? '',
    size_ml: p.size_ml != null ? String(p.size_ml) : '',
    price: p.price != null ? String(p.price) : '',
    low_stock_threshold: p.low_stock_threshold != null ? String(p.low_stock_threshold) : '3',
    promo: p.promo ?? '',
    active: p.active !== false,
    stock: String(p.stock ?? 0),
  };
}

const isInt = (s) => /^-?\d+$/.test(String(s).trim());
const isNum = (s) => String(s).trim() !== '' && Number.isFinite(Number(s));
const orNull = (s) => (s.trim() === '' ? null : s.trim());

function validate(f, isAdd) {
  const e = {};
  if (!f.name.trim()) e.name = 'valid.required';
  if (!f.brand.trim()) e.brand = 'valid.required';
  if (!GENDERS.includes(f.gender)) e.gender = 'valid.required';

  if (String(f.size_ml).trim() === '') e.size_ml = 'valid.required';
  else if (!isInt(f.size_ml)) e.size_ml = 'valid.integer';
  else if (Number(f.size_ml) <= 0) e.size_ml = 'valid.sizePositive';

  if (String(f.price).trim() === '') e.price = 'valid.required';
  else if (!isNum(f.price) || Number(f.price) < 0) e.price = 'valid.nonNegative';

  if (String(f.low_stock_threshold).trim() === '') e.low_stock_threshold = 'valid.required';
  else if (!isInt(f.low_stock_threshold)) e.low_stock_threshold = 'valid.integer';
  else if (Number(f.low_stock_threshold) < 0) e.low_stock_threshold = 'valid.nonNegative';

  if (isAdd) {
    if (String(f.stock).trim() === '') e.stock = 'valid.required';
    else if (!isInt(f.stock)) e.stock = 'valid.integer';
    else if (Number(f.stock) < 0) e.stock = 'valid.nonNegative';
  }
  return e;
}

function toPayload(f, isAdd) {
  const scent = f.scentSelect === OTHER ? orNull(f.scentOther) : f.scentSelect || null;
  const payload = {
    name: f.name.trim(),
    brand: f.brand.trim(),
    gender: f.gender,
    scent_family: scent ? scent.toLowerCase() : null,
    notes: orNull(f.notes),
    season: orNull(f.season),
    size_ml: parseInt(f.size_ml, 10),
    price: Math.round(Number(f.price) * 100) / 100,
    low_stock_threshold: parseInt(f.low_stock_threshold, 10),
    promo: orNull(f.promo),
    active: f.active,
  };
  if (isAdd) payload.stock = parseInt(f.stock, 10);
  return payload;
}

const inputCls = (err) =>
  `min-h-11 w-full rounded-xl border bg-surface px-3 text-base outline-none focus:ring-2 ${
    err ? 'border-danger focus:ring-danger/20' : 'border-line focus:border-gold focus:ring-gold/20'
  }`;

function Field({ label, required, error, hint, children, className = '' }) {
  const t = useT();
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium text-muted">
        {label}
        {required && <span className="text-gold"> *</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-danger">{t(error)}</span>}
      {!error && hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

/** product = null → add mode; otherwise edit mode. */
export default function ProductFormModal({ product, onClose, onSave }) {
  const t = useT();
  const isAdd = !product;
  const [form, setForm] = useState(() => toForm(product));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  async function submit(e) {
    e.preventDefault();
    const errs = validate(form, isAdd);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const firstKey = Object.keys(errs)[0];
      document.querySelector(`[name="${firstKey}"]`)?.focus();
      return;
    }
    setBusy(true);
    const ok = await onSave(product, toPayload(form, isAdd));
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <Modal
      open
      title={isAdd ? t('form.addTitle') : t('form.editTitle')}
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
            form="product-form"
            disabled={busy}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gold px-4 font-semibold text-on-gold shadow-soft hover:bg-gold-dark disabled:opacity-60"
          >
            {busy && <Spinner />}
            <span>{t('form.save')}</span>
          </button>
        </>
      }
    >
      <form id="product-form" onSubmit={submit} noValidate className="grid grid-cols-2 gap-4">
        <Field label={t('form.name')} required error={errors.name} className="col-span-2">
          <input name="name" value={form.name} onChange={set('name')} disabled={busy} className={inputCls(errors.name)} />
        </Field>
        <Field label={t('form.brand')} required error={errors.brand} className="col-span-2 sm:col-span-1">
          <input name="brand" value={form.brand} onChange={set('brand')} disabled={busy} className={inputCls(errors.brand)} />
        </Field>
        <Field label={t('form.gender')} required error={errors.gender} className="col-span-2 sm:col-span-1">
          <select name="gender" value={form.gender} onChange={set('gender')} disabled={busy} className={inputCls(errors.gender)}>
            <option value="">{t('form.choose')}</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {t(`gender.${g}`)}
              </option>
            ))}
          </select>
        </Field>

        <Field label={t('form.scentFamily')} className="col-span-2">
          <select name="scentSelect" value={form.scentSelect} onChange={set('scentSelect')} disabled={busy} className={inputCls(false)}>
            <option value="">{t('form.choose')}</option>
            {SCENT_FAMILIES.map((s) => (
              <option key={s} value={s}>
                {t(`scent.${s}`)}
              </option>
            ))}
            <option value={OTHER}>{t('form.scentOther')}</option>
          </select>
        </Field>
        {form.scentSelect === OTHER && (
          <div className="col-span-2 -mt-2">
            <input
              name="scentOther"
              value={form.scentOther}
              onChange={set('scentOther')}
              disabled={busy}
              placeholder={t('form.scentOtherPlaceholder')}
              aria-label={t('form.scentOtherPlaceholder')}
              className={inputCls(false)}
            />
          </div>
        )}

        <Field label={t('form.notes')} className="col-span-2">
          <textarea
            name="notes"
            rows={3}
            dir="auto"
            value={form.notes}
            onChange={set('notes')}
            disabled={busy}
            placeholder={t('form.notesPlaceholder')}
            className={`${inputCls(false)} py-2`}
          />
        </Field>
        <Field label={t('form.season')} className="col-span-2">
          <input
            name="season"
            dir="auto"
            value={form.season}
            onChange={set('season')}
            disabled={busy}
            placeholder={t('form.seasonPlaceholder')}
            className={inputCls(false)}
          />
        </Field>

        <Field label={t('form.size')} required error={errors.size_ml}>
          <input
            name="size_ml"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            dir="ltr"
            value={form.size_ml}
            onChange={set('size_ml')}
            disabled={busy}
            className={`${inputCls(errors.size_ml)} text-start`}
          />
        </Field>
        <Field label={t('form.price')} required error={errors.price}>
          <input
            name="price"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            dir="ltr"
            value={form.price}
            onChange={set('price')}
            disabled={busy}
            className={`${inputCls(errors.price)} text-start`}
          />
        </Field>

        <Field label={t('form.threshold')} required error={errors.low_stock_threshold}>
          <input
            name="low_stock_threshold"
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            dir="ltr"
            value={form.low_stock_threshold}
            onChange={set('low_stock_threshold')}
            disabled={busy}
            className={`${inputCls(errors.low_stock_threshold)} text-start`}
          />
        </Field>
        {isAdd ? (
          <Field label={t('form.initialStock')} required error={errors.stock}>
            <input
              name="stock"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              dir="ltr"
              value={form.stock}
              onChange={set('stock')}
              disabled={busy}
              className={`${inputCls(errors.stock)} text-start`}
            />
          </Field>
        ) : (
          <Field label={t('stock.label')} hint={t('form.stockReadonly')}>
            <input
              type="text"
              readOnly
              tabIndex={-1}
              dir="ltr"
              value={product.stock ?? 0}
              className="min-h-11 w-full cursor-not-allowed rounded-xl border border-line bg-bg px-3 text-start text-base text-muted outline-none"
            />
          </Field>
        )}

        <Field label={t('form.promo')} className="col-span-2">
          <input
            name="promo"
            dir="auto"
            value={form.promo}
            onChange={set('promo')}
            disabled={busy}
            placeholder={t('form.promoPlaceholder')}
            className={inputCls(false)}
          />
        </Field>

        <label className="col-span-2 flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-xl bg-bg px-4 py-3">
          <span>
            <span className="block font-medium">{t('form.active')}</span>
            <span className="block text-xs text-muted">{t('form.activeHelp')}</span>
          </span>
          <span className="relative inline-flex shrink-0">
            <input
              type="checkbox"
              role="switch"
              name="active"
              checked={form.active}
              onChange={set('active')}
              disabled={busy}
              className="peer sr-only"
            />
            <span className="h-7 w-12 rounded-full bg-line transition peer-checked:bg-gold peer-focus-visible:ring-2 peer-focus-visible:ring-gold/40" />
            <span className="absolute top-1 start-1 size-5 rounded-full bg-white shadow transition ltr:peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5" />
          </span>
        </label>
      </form>
    </Modal>
  );
}
