import type { QuoteEstimate, Quote } from '@profitstudio/restaurant-engine';
import { money } from '../lib/format';

/** Totals of an estimate (the order drawer) or the engine's quote (checkout). */
export function Totals({ q, label }: { q: QuoteEstimate | Quote; label?: string }) {
  return (
    <dl className="totals" aria-label={label ?? 'Order total'}>
      <div><dt>Subtotal</dt><dd>{money(q.subtotal, q.currency)}</dd></div>
      {q.method === 'delivery' && <div><dt>Delivery{q.zone ? ` (${q.zone.name})` : ''}</dt><dd>{q.deliveryFee ? money(q.deliveryFee, q.currency) : 'Free'}</dd></div>}
      {q.tax.amount > 0 && <div><dt>{q.tax.label}{q.tax.included ? ' (included)' : ''}</dt><dd>{money(q.tax.amount, q.currency)}</dd></div>}
      <div className="grand"><dt>{label ?? 'Total'}</dt><dd>{money(q.total, q.currency)}</dd></div>
    </dl>
  );
}
