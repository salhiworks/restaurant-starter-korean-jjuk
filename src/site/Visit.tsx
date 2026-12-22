// Where and when. The address, phone, today's status, weekly hours and delivery areas are the
// engine's (restaurant settings); only the words around them are content.
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { phone, price } from '../lib/format';
import { picture } from '../lib/images';
import { menu } from '../lib/store';
import { WithNumerals } from './Num';
import { StatusLine } from './StatusLine';
import { MenuLink } from './ui';
import { WeekHours } from './WeekHours';

export function Visit() {
  const c = useContent();
  const { ordering: s } = useReadable(menu);
  const a = s?.business.address;
  const zones = s?.methods.delivery.enabled ? s.methods.delivery.zones ?? [] : [];
  const place = c.image('visit.image'); const pic = picture(place);
  return (
    <div className="visit">
      <section className="visit-top" data-ground="black" aria-labelledby="visit-h">
        {place && pic && <img src={pic.src} srcSet={pic.srcSet} sizes="(min-width: 900px) 60vw, 100vw" alt={place.alt} width={place.w} height={place.h} decoding="async" />}
        <div className="visit-words">
          <h1 id="visit-h" className="title">{c.text('visit.title')}</h1>
          {a && <address>{a.line1}{a.line2 && <>, {a.line2}</>}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
          {s?.business.phone && <p><a href={`tel:${s.business.phone}`} className="plain-link">{phone(s.business.phone)}</a></p>}
          {c.text('visit.parking') && <p>{c.text('visit.parking')}</p>}
        </div>
      </section>
      <div className="visit-grid">
        <section className="visit-cell" data-ground="tangerine" aria-labelledby="hours">
          <WeekHours headClass="visit-name" />
          {s && <StatusLine status={s} />}
        </section>
        <section className="visit-cell" data-ground="cheese" aria-labelledby="pickup">
          <h2 id="pickup" className="visit-name">Pickup</h2>
          {c.text('visit.body').split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
          {s?.methods.pickup.enabled && <p><WithNumerals text={`Ready about ${s.methods.pickup.prepMinutes} minutes after we accept your order.`} /></p>}
          <p><MenuLink className="press">Order for pickup</MenuLink></p>
        </section>
        <section className="visit-cell" data-ground="sky" aria-labelledby="delivery">
          <h2 id="delivery" className="visit-name">Delivery</h2>
          {s && (zones.length === 0
            ? <p>We are not delivering right now. Pickup is on whenever we are open.</p>
            : (
              <>
                <p><WithNumerals text={`About ${s.methods.delivery.prepMinutes} minutes, to these areas:`} /></p>
                <ul className="zones">
                  {zones.map((z) => <li key={z.id}><span>{z.name}</span><span className="num">{z.fee ? price(z.fee, s.currency) : 'Free'}</span>{z.minimum ? <small>orders from <span className="num">{price(z.minimum, s.currency)}</span></small> : null}</li>)}
                </ul>
              </>
            ))}
        </section>
      </div>
    </div>
  );
}
