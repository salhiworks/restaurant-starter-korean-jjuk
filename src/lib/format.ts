import { formatMoney } from '@profitstudio/restaurant-engine';
import { site } from '../content/site';

// The currency is always the engine's (menu, ordering status, quote or order): never a default here.
export const money = (amount: number, currency: string) => formatMoney(amount, currency, site.locale);
/** A menu price without empty cents ($16 rather than $16.00); totals keep them. */
export const price = (amount: number, currency: string) => money(amount, currency).replace(/[.,]00(?=\D*$)/, '');
/** Sizes are stored as 12" and 16"; the menu sets them with a proper double prime. */
export const sizeName = (name: string) => name.replace(/"/g, '″');

export function timeIn(iso: string, timeZone: string, withDay = false) {
  // A no-break space keeps "12:00 AM" on one line (browsers format it with an ordinary space).
  return new Intl.DateTimeFormat(site.locale, { timeZone, hour: 'numeric', minute: '2-digit', ...(withDay ? { weekday: 'short' } : {}) })
    .format(new Date(iso)).replace(/[ \u202f](?=[AaPp]\.?[Mm]\.?$)/, '\u00a0');
}
export function dayLabel(date: string, timeZone: string, today: string) {
  if (date === today) return 'Today';
  const d = new Date(`${date}T12:00:00Z`);
  void timeZone; // dates are calendar days already in the restaurant's zone
  return new Intl.DateTimeFormat(site.locale, { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(d);
}

/** North American numbers as (512) 555-0142; anything else as stored. */
export function phone(e164: string) {
  const m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : e164;
}
