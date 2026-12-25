import { useT } from '../i18n.js';
import { stockStatus } from '../lib/productStatus.js';

const pill = 'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold';

export function StatusBadge({ product }) {
  const t = useT();
  const s = stockStatus(product);
  const cls =
    s === 'out' ? 'bg-danger-soft text-danger' : s === 'low' ? 'bg-warn-soft text-warn' : 'bg-ok-soft text-ok';
  return <span className={`${pill} ${cls}`}>{t(`status.${s}`)}</span>;
}

export function GenderBadge({ gender }) {
  const t = useT();
  if (!gender) return null;
  return <span className={`${pill} border border-line bg-bg text-muted`}>{t(`gender.${gender}`)}</span>;
}

export function HiddenBadge() {
  const t = useT();
  return <span className={`${pill} border border-line bg-bg text-muted`}>{t('status.hidden')}</span>;
}

export function PromoTag({ promo }) {
  if (!promo) return null;
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-dark">
      <span aria-hidden="true">✦</span>
      <span className="truncate">{promo}</span>
    </span>
  );
}
