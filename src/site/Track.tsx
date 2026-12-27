// After the order: the confirmation and the tracking page. The cheese stretches a little further
// with every step and snaps when the food is ready; the engine decides every status.
import { useEffect, useState } from 'react';
import { readTrackingToken, trackingPath, type OrderStatus, type TrackedOrder } from '@profitstudio/restaurant-engine';
import { useReadable, useTracking } from '@profitstudio/restaurant-engine/react';
import { client, demo, isSimulated } from '../lib/engine';
import { money, phone, timeIn } from '../lib/format';
import { Link, onNavigate } from '../lib/router';
import { menu, myOrders } from '../lib/store';
import { useContent } from '../lib/content';
import { Name } from './names';
import { WithNumerals } from './Num';
import { Pull } from './Pull';
import { useMedia } from './Home';

const STATUS: Record<OrderStatus, string> = {
  received: 'Waiting for the restaurant to accept', accepted: 'Accepted', preparing: 'Being prepared', ready: 'Ready',
  out_for_delivery: 'Out for delivery', completed: 'Completed', rejected: 'Not accepted', cancelled: 'Cancelled', expired: 'Not accepted in time', no_show: 'Not picked up',
};
/** The word behind the cheese (letters A to Z only: they stretch). Until the cheese snaps it is the sound of it. */
const WORD: Partial<Record<OrderStatus, string>> = { ready: 'READY', out_for_delivery: 'COMING', completed: 'EAT', rejected: 'NO', cancelled: 'NO', expired: 'NO', no_show: 'MISSED' };
/** How far the cheese is pulled at each step. */
const STRETCH: Partial<Record<OrderStatus, number>> = { received: -0.2, accepted: 0.1, preparing: 0.55, ready: 0.75, out_for_delivery: 0.75, completed: 0.75 };
const REASON: Record<string, string> = {
  sold_out: 'Something you ordered sold out.', closing: 'The stall is closing.', too_busy: 'The fryer is too busy right now.',
  outside_area: 'The address is outside the delivery area.', customer_request: 'Cancelled at your request.', test: 'This was a test order.', other: '',
};
const FINAL_BAD: OrderStatus[] = ['rejected', 'cancelled', 'expired', 'no_show'];
const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
/** Times read as the restaurant's clock, as they did at checkout; the device's until the restaurant is known. */
function useRestaurantTz() {
  const { ordering, menu: m } = useReadable(menu);
  return ordering?.timeZone ?? m?.timeZone ?? deviceTz;
}
const STEPS: Record<'pickup' | 'delivery', OrderStatus[]> = {
  pickup: ['received', 'accepted', 'preparing', 'ready', 'completed'],
  delivery: ['received', 'accepted', 'preparing', 'out_for_delivery', 'completed'],
};
/** The headline of an order that ended without food: plain words instead of the cheerful ones. */
const ENDED_AS: Partial<Record<OrderStatus, string>> = { rejected: 'This order was not accepted', expired: 'This order was not accepted', cancelled: 'This order was cancelled', no_show: 'This order was not picked up' };

function useToken() {
  const [token, setToken] = useState(() => readTrackingToken(location.hash));
  // The website's own links change the address without a hashchange: listen to both.
  useEffect(() => { const on = () => setToken(readTrackingToken(location.hash)); const off = onNavigate(on); window.addEventListener('hashchange', on); return () => { off(); window.removeEventListener('hashchange', on); }; }, []);
  return token;
}

/** Follows the order; in a demo, refreshes as soon as the dashboard (this tab or another) changes it. */
function useOrder(token: string | null) {
  const t = useTracking(client, token, { pollMs: isSimulated ? 4000 : 15000 });
  useEffect(() => demo?.subscribe(() => void t.tracker?.refresh()), [t.tracker]);
  return t;
}

export function OrderPlaced() {
  const token = useToken();
  const t = useOrder(token);
  const tz = useRestaurantTz();
  if (!token) return <NoToken />;
  const o = t.order;
  return (
    <div className="page page--track" data-ground="white">
      {o && <Stretch o={o} />}
      <h1 className="title">{(o && ENDED_AS[o.status]) ?? 'We have your order'}</h1>
      {isSimulated && <p className="fine" role="note">Demo order: no restaurant receives this. It lives in this browser only.</p>}
      {t.status === 'loading' && <p role="status" className="lead">Loading your order…</p>}
      {o && (
        <div className="track-grid">
          <div>
            <p className="order-code">Order <span className="num">{o.code}</span></p>
            <p className="status-line">{o.status === 'received' ? <WithNumerals text={`${o.business.name} will confirm it shortly${o.acceptanceDeadline ? `, by ${timeIn(o.acceptanceDeadline, tz)}` : ''}.`} /> : <>{STATUS[o.status]}{FINAL_BAD.includes(o.status) && o.reason && REASON[o.reason] ? ` — ${REASON[o.reason]}` : ''}</>}</p>
            <p className="track-actions">
              <Link to={trackingPath(token, '/track')} className="press press--accent">Track this order</Link>
              {__RESTAURANT_MODE__ === 'demo' && <Link to="/admin#/orders" className="press">View demo dashboard</Link>}
            </p>
            <p className="fine">Keep this page’s link to follow your order. Anyone with the link can see it, so share it only with people picking up for you.</p>
          </div>
          <OrderDetails o={o} />
        </div>
      )}
      {t.status === 'not_found' && <NotFound />}
    </div>
  );
}

export function Track() {
  const token = useToken();
  const t = useOrder(token);
  if (!token) return <NoToken />;
  const o = t.order;
  return (
    <div className="page page--track" data-ground="white">
      {o && <Stretch o={o} />}
      <h1 className="title">{o ? <>Order <span className="num">{o.code}</span></> : 'Your order'}</h1>
      {t.status === 'loading' && <p role="status" className="lead">Loading your order…</p>}
      {t.status === 'not_found' && <NotFound />}
      {t.error && t.order && <p className="fine" role="status">Could not refresh just now; showing the last update.</p>}
      {o && (
        <div className="track-grid">
          <div>
            <Progress o={o} />
            {isSimulated && <p className="fine" role="note">Demo order: no restaurant receives this.</p>}
            {__RESTAURANT_MODE__ === 'demo' && o.status !== 'completed' && <p><Link to="/admin#/orders" className="plain-link">Open the demo dashboard to move this order along</Link></p>}
          </div>
          <OrderDetails o={o} />
        </div>
      )}
    </div>
  );
}

/** On a phone the halves are nearer the edges: the same steps, shorter pulls, so both stay in the picture. */
function useReach() { const phone = useMedia('(max-width: 719px)'); return (n: number) => (phone && n > 0 ? n * 0.42 : n); }

/** The order as cheese. Decoration for the eye: the words under it say the same. */
function Stretch({ o }: { o: TrackedOrder }) {
  const image = useContent().image('top.pull');
  const reach = useReach();
  const bad = FINAL_BAD.includes(o.status);
  if (!image) return null;
  return (
    <div className="track-pull" data-ground={bad ? 'black' : 'sky'} data-status={o.status} aria-hidden="true">
      <Pull image={{ ...image, alt: '' }} axis="x" word={WORD[o.status] ?? 'JJUK'} stretch={reach(bad ? 0.4 : STRETCH[o.status] ?? 0)} snapped={bad || o.status === 'ready' || o.status === 'out_for_delivery' || o.status === 'completed'} sizes="(min-width: 720px) 80vw, 130vw" />
    </div>
  );
}

/** The page that is not there: a pull that went too far. */
export function Snapped() {
  const image = useContent().image('top.pull'); const reach = useReach();
  return image && <div className="track-pull" data-ground="sky" aria-hidden="true"><Pull image={{ ...image, alt: '' }} axis="x" word="OOPS" stretch={reach(0.75)} snapped sizes="(min-width: 720px) 80vw, 130vw" /></div>;
}

function Progress({ o }: { o: TrackedOrder }) {
  const final = FINAL_BAD.includes(o.status);
  const tz = useRestaurantTz();
  const at = new Map(o.timeline.map((e) => [e.status, e.at]));
  return (
    <>
      <p className={`status-line${final ? ' bad' : ''}`} role="status" aria-live="polite">
        <strong>{STATUS[o.status]}</strong>{final && o.reason && REASON[o.reason] ? ` — ${REASON[o.reason]}` : ''}
        {!final && o.status !== 'completed' && !(o.status === 'ready' && o.method === 'pickup') && <> · {o.asap ? 'estimated' : 'scheduled for'} <span className="num">{timeIn(o.estimatedReadyAt, tz, !o.asap)}</span></>}
      </p>
      {!final && (
        <ol className="steps">
          {STEPS[o.method].map((s) => (
            <li key={s} className={s === o.status ? 'current' : at.has(s) ? 'done' : undefined} aria-current={s === o.status ? 'step' : undefined}>
              <span>{s === 'received' ? 'Received' : STATUS[s]}</span>
              {at.get(s) ? <span className="num">{timeIn(at.get(s)!, tz)}</span> : <span />}
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

function OrderDetails({ o }: { o: TrackedOrder }) {
  return (
    <section aria-labelledby="od" className="summary" data-ground="cheese">
      <h2 id="od" className="ask">Details</h2>
      <p className="muted">{o.method === 'pickup' ? 'Pickup' : `Delivery${o.deliveryArea ? ` · ${o.deliveryArea}` : ''}`} · pay {o.payment.method === 'cash' ? 'cash' : 'by card'} in person</p>
      <ul className="lines">
        {o.lines.map((l, i) => (
          <li key={i}>
            <span><span className="num">{l.quantity}</span> × <Name text={l.name} />{l.variantName ? <> <WithNumerals text={l.variantName} /></> : null}{l.options.length ? <span className="muted"> · {l.options.map((x) => x.name).join(', ')}</span> : null}</span>
            <span className="num">{money(l.lineTotal, o.currency)}</span>
          </li>
        ))}
      </ul>
      <p className="details-total">Total <span className="num">{money(o.total, o.currency)}</span></p>
      {o.business.phone && <p className="muted">Questions? Call <a href={`tel:${o.business.phone}`} className="num">{phone(o.business.phone)}</a>.</p>}
    </section>
  );
}

function NoToken() {
  const mine = myOrders();
  return (
    <div className="page" data-ground="sky">
      <h1 className="title">Track an order</h1>
      <p className="lead">Open the link from your order confirmation to follow it.</p>
      {mine.length > 0 && (
        <div className="my-orders">
          <h2 className="ask">Orders from this browser</h2>
          <ul>{mine.map((o) => <li key={o.code}><Link to={trackingPath(o.token, '/track')} className="plain-link">Order <span className="num">{o.code}</span></Link></li>)}</ul>
        </div>
      )}
    </div>
  );
}
function NotFound() { return <p role="alert" className="problem">We could not find this order. Check that you opened the whole link from your confirmation.</p>; }
