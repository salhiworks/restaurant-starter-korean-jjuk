// The week's opening hours, read from the restaurant's dashboard (Settings → Hours):
// never typed into the website, so the page and the ordering rules always agree.
import { closureOn, isoWeekday, weekSchedule, type DayWindow } from '@profitstudio/restaurant-engine';
import { useHours } from '@profitstudio/restaurant-engine/react';
import { site } from '../content/site';
import { client, demo } from '../lib/engine';

const subscribe = demo ? (listener: () => void) => demo!.subscribe(listener) : undefined;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function clock(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  // A no-break space keeps "5:00 PM" on one line.
  return new Date(Date.UTC(2026, 0, 5, h, m)).toLocaleTimeString(site.locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })
    .replace(/[ \u202f](?=[AaPp]\.?[Mm]\.?$)/, '\u00a0');
}
/** Closing at midnight is still "tonight"; any later closing time is on the next day. */
const atMidnight = (hhmm: string) => hhmm.split(':').every((n) => Number(n) === 0);
const range = (w: DayWindow) => (w.allDay ? 'Open 24 hours' : `${clock(w.opens)} – ${clock(w.closes)}${w.overnight && !atMidnight(w.closes) ? ' (next\u00a0day)' : ''}`);
const date = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(site.locale, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

export function WeekHours({ headClass }: { headClass: string }) {
  const h = useHours(client, { subscribe });
  if (h.status !== 'ready') return null; // no hours rather than wrong ones
  const { hours } = h;
  const today = isoWeekday(hours.today);
  const closedToday = closureOn(hours, hours.today);
  return (
    <div className="week-hours">
      <h3 id="hours" className={`${headClass} hours-head`}>Hours</h3>
      <table aria-labelledby="hours">
        <tbody>
          {weekSchedule(hours.opening).map((d) => (
            <tr key={d.weekday} aria-current={d.weekday === today ? 'date' : undefined}>
              <th scope="row">{DAYS[d.weekday - 1]}{d.weekday === today && <span className="hours-today">Today</span>}</th>
              <td className="num">{d.weekday === today && closedToday ? 'Closed today' : d.windows.length ? d.windows.map(range).join(', ') : 'Closed'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {hours.closures.length > 0 && (
        <p className="hours-closures">Closed {hours.closures.map((c) => (c.startsOn === c.endsOn ? date(c.startsOn) : `${date(c.startsOn)} – ${date(c.endsOn)}`)).join('; ')}.</p>
      )}
    </div>
  );
}
