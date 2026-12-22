// The order: one panel, shown as a card over any page and as the /cart page.
// Lines on one side; pickup or delivery, when, and the engine's estimate on the other.
// Checkout asks the engine for the real price.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FulfillmentMethod, OrderingStatus } from '@profitstudio/restaurant-engine';
import { messageFor } from '@profitstudio/restaurant-engine/storefront';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { client } from '../lib/engine';
import { dayLabel, money, price, timeIn } from '../lib/format';
import { navigate } from '../lib/router';
import { cart, menu } from '../lib/store';
import { Close, Stepper } from './DishCard';
import { english, Name } from './names';
import { WithNumerals } from './Num';
import { StatusLine } from './StatusLine';
import { Totals } from './Summary';
import { MenuLink } from './ui';

const localDate = (iso: string, tz: string) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
const nextDay = (date: string, n: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/**
 * The days after today that the restaurant takes orders for (its "days ahead" setting, at most a week).
 * The engine lists one day's times per ordering status, so each of those days is asked for on its own.
 */
function useDaysAhead(status: OrderingStatus | null): OrderingStatus[] {
  const [days, setDays] = useState<OrderingStatus[]>([]);
  useEffect(() => {
    const ahead = status?.accepting ? Math.min(status.scheduling.daysAhead, 7) : 0;
    if (!status || ahead <= 0) { setDays([]); return; }
    let alive = true;
    Promise.all(Array.from({ length: ahead }, (_, i) => client.getOrderingStatus(nextDay(status.date, i + 1)))).then(
      (rs) => { if (alive) setDays(rs.flatMap((r) => (r.ok ? [r.data] : []))); },
      () => { if (alive) setDays([]); },
    );
    return () => { alive = false; };
  }, [status]);
  return days;
}

function OrderPanel({ onClose }: { onClose?(): void }) {
  const c = useReadable(cart);
  const { menu: m, ordering } = useReadable(menu);
  const ahead = useDaysAhead(ordering ?? null);
  const estimate = useMemo(() => (m && ordering && c.lines.length ? cart.estimate(m, ordering) : null), [m, ordering, c]);
  const Title = onClose ? 'h2' : 'h1';
  const head = <header className="order-head"><Title id="order-h" className="title">Your order</Title>{onClose && <Close onClick={onClose} />}</header>;
  if (!c.lines.length) {
    return <div className="order order--empty">{head}<p className="lead">Nothing in it yet.</p><p><MenuLink className="press press--accent" onClick={onClose}>See the menu</MenuLink></p></div>;
  }
  if (!m || !ordering) return <div className="order">{head}<p className="lead" role="status">Loading…</p></div>;
  const f = c.fulfillment;
  // Today's times and those of the days ahead, for the chosen method. When "as soon as possible"
  // is not on offer (closed now, or too late today), the order needs one of these times.
  const slots = [...ordering.methods[f.method].slots, ...ahead.flatMap((d) => d.methods[f.method].slots)];
  const needsTime = !ordering.methods[f.method].asap && !f.requestedAt;
  const blocked = !estimate?.ok || (f.method === 'delivery' && !f.zoneId) || needsTime;
  // Paused or off: the status line already says so; the refusal is said once, quietly, under the button.
  const refused = !!estimate && !estimate.ok && !ordering.accepting && estimate.error.code === ordering.refusal;
  return (
    <div className="order">
      {head}
      <div className="order-scroll">
        <ul className="lines">
          {c.lines.map((l) => (
            <li key={l.key} className="line">
              <div className="line-words">
                <p className="line-name"><Name text={l.display.name} /></p>
                {(l.display.variantName || l.display.options.length > 0) && <p className="line-more">{[l.display.variantName, ...l.display.options].filter(Boolean).join(', ')}</p>}
                {l.instructions && <p className="line-more">“{l.instructions}”</p>}
              </div>
              <Stepper value={l.quantity} label={`Quantity of ${english(l.display.name)}`} of={english(l.display.name)} onChange={(n) => cart.setQuantity(l.key, n)} onRemove={() => cart.remove(l.key)} />
              <p className="line-total num">{money(l.display.unitEstimate * l.quantity, m.currency)}</p>
            </li>
          ))}
        </ul>
        <div className="order-side">
          <StatusLine status={ordering} />
          <Fulfillment status={ordering} slots={slots} />
          {estimate && (estimate.ok
            ? <Totals q={estimate.data} label="Estimated total" />
            : !refused && <p className="problem" role="alert">{messageFor(estimate.error)}</p>)}
        </div>
      </div>
      <div className="order-foot">
        <button type="button" className="press press--accent checkout-btn" disabled={blocked} onClick={() => { onClose?.(); navigate('/checkout'); }}>
          <span>Go to checkout</span>{estimate?.ok && <span className="num">{money(estimate.data.total, estimate.data.currency)}</span>}
        </button>
        <p className="fine">{refused ? messageFor(estimate.error)
          : f.method === 'delivery' && !f.zoneId ? 'Choose your delivery area first.'
          : needsTime ? (slots.length ? 'Choose a time first.' : 'No times are available right now.')
          : 'The restaurant confirms the final price at checkout.'}</p>
      </div>
    </div>
  );
}

/** The /cart page: the same panel, as the page. */
export function OrderPage() { return <div className="page page--order" data-ground="cheese"><OrderPanel /></div>; }

export function OrderDialog({ open, onClose }: { open: boolean; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} className="card card--order" data-ground="cheese" aria-labelledby="order-h" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      {open && <OrderPanel onClose={() => ref.current?.close()} />}
    </dialog>
  );
}

function Fulfillment({ status, slots }: { status: OrderingStatus; slots: OrderingStatus['methods']['pickup']['slots'] }) {
  const { fulfillment: f } = useReadable(cart);
  const methods = (['pickup', 'delivery'] as FulfillmentMethod[]).filter((x) => status.methods[x].enabled);
  const ms = status.methods[f.method];
  const tz = status.timeZone;
  const days = useMemo(() => {
    const by = new Map<string, typeof slots>();
    for (const s of slots) { const d = localDate(s.at, tz); by.set(d, [...(by.get(d) ?? []), s]); }
    return by;
  }, [slots, tz]);
  const chosenDay = f.requestedAt ? localDate(f.requestedAt, tz) : [...days.keys()][0];
  const zone = ms.zones?.find((z) => z.id === f.zoneId) ?? null;
  const set = (patch: Partial<typeof f>) => cart.setFulfillment({ ...f, ...patch });
  return (
    <section className="how" aria-label="Pickup or delivery">
      <fieldset>
        <legend className="ask">How</legend>
        <div className="picks picks--wide">
          {methods.map((x) => (
            <label key={x} className="pick">
              <input type="radio" name="method" checked={f.method === x} onChange={() => cart.setFulfillment({ method: x, requestedAt: null, zoneId: null, postcode: null })} />
              <span>{x === 'pickup' ? 'Pickup' : 'Delivery'}</span>
              <span className="pick-more"><WithNumerals text={x === 'pickup' ? `ready in about ${status.methods.pickup.prepMinutes} min` : `about ${status.methods.delivery.prepMinutes} min`} /></span>
            </label>
          ))}
        </div>
      </fieldset>
      {f.method === 'delivery' && ms.zones && (
        <div className={zone?.postcodeRequired ? 'row-2' : undefined}>
          <div className="field">
            <label htmlFor="zone">Delivery area</label>
            <select id="zone" value={f.zoneId ?? ''} onChange={(e) => set({ zoneId: e.target.value || null, postcode: null })} required>
              <option value="">Choose your area</option>
              {ms.zones.map((z) => <option key={z.id} value={z.id}>{z.name} — {z.fee ? price(z.fee, status.currency) : 'free'}{z.minimum ? `, minimum ${price(z.minimum, status.currency)}` : ''}</option>)}
            </select>
          </div>
          {zone?.postcodeRequired && (
            <div className="field">
              <label htmlFor="zip">ZIP code</label>
              <input id="zip" inputMode="numeric" autoComplete="postal-code" value={f.postcode ?? ''} onChange={(e) => set({ postcode: e.target.value })} required />
            </div>
          )}
        </div>
      )}
      <fieldset>
        <legend className="ask">When</legend>
        {(ms.asap || slots.length > 0) && (
          <div className="picks">
            {ms.asap && (
              <label className="pick"><input type="radio" name="when" checked={!f.requestedAt} onChange={() => set({ requestedAt: null })} /><span>As soon as possible</span></label>
            )}
            {slots.length > 0 && (
              <label className="pick"><input type="radio" name="when" checked={!!f.requestedAt} onChange={() => set({ requestedAt: slots[0]!.at })} /><span>Schedule for later</span></label>
            )}
          </div>
        )}
        {!ms.asap && slots.length === 0 && (status.accepting
          ? <p className="problem">No times are available for {f.method} right now.</p>
          : <p className="hint">Times open again with online orders.</p>)}
        {f.requestedAt && (
          <div className="row-when">
            <div className="field">
              <label htmlFor="day">Day</label>
              <select id="day" value={chosenDay} onChange={(e) => set({ requestedAt: days.get(e.target.value)?.[0]?.at ?? null })}>
                {[...days.keys()].map((d) => <option key={d} value={d}>{dayLabel(d, tz, status.date)}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="time">Time</label>
              <select id="time" value={f.requestedAt} onChange={(e) => set({ requestedAt: e.target.value })}>
                {(days.get(chosenDay ?? '') ?? []).map((s) => <option key={s.at} value={s.at} disabled={s.remaining === 0}>{timeIn(s.at, tz)}{s.remaining === 0 ? ' (full)' : ''}</option>)}
              </select>
            </div>
          </div>
        )}
      </fieldset>
    </section>
  );
}
