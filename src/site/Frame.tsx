// The frame of every public page: the black bar of sticker tabs (at the foot of the first screen on
// the home page, then stuck to the top; under the thumb on a phone), the order, the dish card,
// the sticker that lands on the order button, and the footer.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MODE_NOTICES, type MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { createItemSelection } from '@profitstudio/restaurant-engine/storefront';
import { useContent } from '../lib/content';
import { demo, isSimulated } from '../lib/engine';
import { phone, price } from '../lib/format';
import { isBundledPicture, itemImage } from '../lib/images';
import { Link, navigate } from '../lib/router';
import { cart, forgetMyOrders, menu } from '../lib/store';
import { DishCard } from './DishCard';
import { english, sameName } from './names';
import { OrderDialog } from './Order';
import { calm, MenuLink, SectionLink, slug, UiContext, type Ground, type Ui } from './ui';

/**
 * Demo and preview only: what this website is, in the engine's words, at the foot of every page.
 * Nothing sits over the website itself (docs/DEMO-PRESENTATION.md): the checkout says it again above
 * "Place order". Callers branch on the build-time constant, so production never contains it.
 */
function DemoNotice() {
  const n = MODE_NOTICES[__RESTAURANT_MODE__ === 'demo' ? 'demo' : 'preview'];
  return <p className="footer-mode"><strong>{n.title}.</strong> {n.body}</p>;
}

const PAGES = [{ to: '/how-to-pull', label: 'How to pull' }, { to: '/visit', label: 'Visit' }, { to: '/track', label: 'Track' }];
/** Pages where the order is already the whole page: the bar keeps the way home and drops the rest. */
const ORDER_PAGES = ['/cart', '/checkout', '/order-placed'];
const SITE_IMAGES = ['top.pull', 'top.pullTall', 'how.batter', 'visit.image'];

export interface Look { category: string; short: string; layout: string; ground: Ground }
const SPARE: Ground[] = ['white', 'sky', 'cheese'];
/** How a category looks: the owner's row for it, or a plain list in a colour of its own. */
export function lookFor(looks: Record<string, unknown>[], name: string, index: number): Look {
  const row = looks.find((l) => sameName(String(l.category ?? ''), name));
  return row
    ? { category: name, short: String(row.short || english(name)), layout: String(row.layout), ground: row.ground as Ground }
    : { category: name, short: english(name), layout: 'list', ground: SPARE[index % SPARE.length] };
}

export function Frame({ path, children }: { path: string; children: ReactNode }) {
  const { itemCount, lines } = useReadable(cart);
  const { menu: m, ordering } = useReadable(menu);
  const c = useContent();
  const usesBundled = useMemo(() => !isSimulated && (
    SITE_IMAGES.some((id) => isBundledPicture(c.image(id)?.path))
    || (m?.categories ?? []).some((cat) => cat.items.some((i) => isBundledPicture(itemImage(i))))
  ), [c, m]);
  const name = c.text('brand.name'); const place = c.text('brand.place');
  // A display estimate from the engine's own line estimates; checkout shows the engine's quote.
  const estimate = useMemo(() => lines.reduce((n, l) => n + l.display.unitEstimate * l.quantity, 0), [lines]);

  const [orderOpen, setOrderOpen] = useState(false);
  const [dish, setDish] = useState<{ item: MenuItem; ground: Ground } | null>(null);
  const [said, setSaid] = useState('');
  const [toast, setToast] = useState('');
  const button = useRef<HTMLButtonElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  const openOrder = useCallback(() => {
    if (location.pathname === '/checkout') { navigate('/cart'); return; } // checkout re-quotes when it opens again
    setOrderOpen(true);
  }, []);

  /** The count sticker flies from what was pressed to the order button and lands there. */
  const land = useCallback((from: DOMRect | null, words: string) => {
    setSaid(''); requestAnimationFrame(() => setSaid(words));
    const to = count.current?.getBoundingClientRect() ?? button.current?.getBoundingClientRect();
    if (!to || calm()) return;
    button.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1)', offset: 0.55 }, { transform: 'scale(.93)', offset: 0.68 }, { transform: 'scale(1.05)', offset: 0.84 }, { transform: 'scale(1)' }], { duration: 620, easing: 'ease-out' });
    if (!from) return;
    const s = document.createElement('span'); s.className = 'flying'; s.textContent = '+1'; s.setAttribute('aria-hidden', 'true');
    s.style.left = `${to.left + to.width / 2 - 24}px`; s.style.top = `${to.top + to.height / 2 - 24}px`;
    document.body.append(s);
    const dx = from.left + from.width / 2 - (to.left + to.width / 2); const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    s.animate([{ transform: `translate(${dx}px, ${dy}px) rotate(-14deg) scale(.6)` }, { transform: `translate(${dx * 0.72}px, ${dy * 0.8 - 60}px) rotate(10deg) scale(1.5)`, offset: 0.32 }, { transform: 'translate(0,0) rotate(-6deg) scale(.8)' }], { duration: 460, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => s.remove();
  }, []);
  const addDish = useCallback((item: MenuItem, from: HTMLElement) => {
    const line = createItemSelection(item).confirm();
    if (!line) return;
    cart.add(line);
    land(from.getBoundingClientRect(), `${english(item.name)} added to your order.`);
  }, [land]);
  const openDish = useCallback((item: MenuItem, ground: Ground) => setDish({ item, ground }), []);
  const ui = useMemo<Ui>(() => ({ openOrder, openDish, addDish }), [openOrder, openDish, addDish]);

  // Demo and preview: the demo back to its fixture, in this browser only. Production folds it away.
  const resetDemo = __RESTAURANT_MODE__ !== 'production' ? () => {
    if (!demo || !confirm('Reset the demo? Orders and changes made in this browser are removed.')) return;
    demo.reset(); cart.clear(); forgetMyOrders(); void menu.load();
    navigate('/');
    document.getElementById('main')?.focus({ preventScroll: true });
    setToast('The demo is reset.');
    window.setTimeout(() => setToast(''), 4500);
  } : undefined;

  useEffect(() => { setOrderOpen(false); setDish(null); }, [path]);

  const looks = c.list('stall.blocks');
  const tabs = (m?.categories ?? []).filter((x) => x.items.length > 0).map((x, i) => ({ id: `c-${slug(english(x.name))}`, name: english(x.name), look: lookFor(looks, x.name, i) }));
  const current = useCurrent(path === '/' ? tabs.map((t) => t.id).join() : '');
  const strip = useRef<HTMLDivElement>(null);
  // The tab of the block in view stays in view itself.
  useEffect(() => {
    const el = strip.current; const tab = el?.querySelector<HTMLElement>('[aria-current="location"]');
    if (el) el.scrollTo({ left: tab ? tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2 : 0, behavior: calm() ? 'auto' : 'smooth' });
  }, [current]);

  const ordersOnly = ORDER_PAGES.includes(path);
  const a = ordering?.business.address;
  const links = c.list('footer.links').map((x) => x.link as { href: string; label?: string } | null).filter((l): l is { href: string; label?: string } => !!l);
  const items = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;
  const sticker = c.text('brand.sticker');

  return (
    <UiContext.Provider value={ui}>
      <div className={`site${path === '/' ? ' is-home' : ''}${ordersOnly ? ' is-order' : ''}`}>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top">
          <Link to="/" className="round-sticker" aria-label={`${name}, home`}><span lang={/[\uac00-\ud7a3]/.test(sticker) ? 'ko' : undefined}>{sticker}</span></Link>
          <nav aria-label="Pages" className="pages">
            {PAGES.map((n) => <Link key={n.to} to={n.to} aria-current={path === n.to ? 'page' : undefined}>{n.label}</Link>)}
          </nav>
        </header>
        <div className="bar">
          <Link to="/" className="round-sticker bar-home" aria-label={`${name}, home`}><span lang={/[\uac00-\ud7a3]/.test(sticker) ? 'ko' : undefined}>{sticker}</span></Link>
          <nav aria-label="Menu" className="tabs" ref={strip}>
            {tabs.map((t) => <SectionLink key={t.id} id={t.id} className={`tab tab--${t.look.ground}`} current={current === t.id}>{t.look.short}</SectionLink>)}
          </nav>
          <button type="button" ref={button} className="order-btn" onClick={openOrder} aria-haspopup={path === '/checkout' ? undefined : 'dialog'}
            aria-label={itemCount ? `Your order, ${items}${m ? `, ${price(estimate, m.currency)}` : ''}` : 'Your order, empty'}>
            <span>{itemCount && m ? <span className="num">{price(estimate, m.currency)}</span> : 'Order'}</span>
            {itemCount > 0 && <span ref={count} className="count" data-n={itemCount} aria-hidden="true" />}
          </button>
        </div>

        <main id="main" tabIndex={-1}>{children}</main>

        <footer className="foot">
          <div className="foot-in">
            <p className={`foot-name${name.length > 8 ? ' is-long' : ''}${/\S{13,}/.test(name) ? ' long-word' : ''}`}>{name}</p>
            <div className="foot-col">
              {place && <p>{place}</p>}
              {a && <address>{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
              {ordering?.business.phone && <a href={`tel:${ordering.business.phone}`}>{phone(ordering.business.phone)}</a>}
              {links.map((l, i) => <a key={i} href={l.href} rel="noopener">{l.label || l.href.replace(/^(mailto|tel):/, '')}</a>)}
            </div>
            <nav className="foot-col" aria-label="Footer">
              <MenuLink>Menu</MenuLink>
              {PAGES.map((n) => <Link key={n.to} to={n.to}>{n.label}</Link>)}
            </nav>
            <div className="foot-small">
              {__RESTAURANT_MODE__ !== 'production' && <DemoNotice />}
              {c.text('footer.note') && <p>{c.text('footer.note')}</p>}
              {/* The bundled pictures are AI illustrations. The demo and preview always say so; a live
                  site says so quietly only while it still shows one of them. */}
              {isSimulated
                ? <p>The food and stall pictures are AI illustrations made for this demo.</p>
                : usesBundled && <p>Illustrative food pictures made with AI.</p>}
              <p className="foot-links">
                <Link to="/admin">{__RESTAURANT_MODE__ === 'demo' ? 'Demo dashboard' : 'Restaurant dashboard'}</Link>
                {__RESTAURANT_MODE__ !== 'production' && <button type="button" onClick={resetDemo}>{MODE_NOTICES.demo.reset}</button>}
              </p>
            </div>
          </div>
        </footer>

        <OrderDialog open={orderOpen} onClose={() => setOrderOpen(false)} />
        {dish && m && <DishCard key={dish.item.id} item={dish.item} ground={dish.ground} menu={m} onClose={(added) => { setDish(null); if (added) land(null, `${english(added)} added to your order.`); }} />}
        <p className="sr-only" role="status" aria-live="polite">{said}</p>
        <div className="toast-region" role="status" aria-live="polite">{toast && <p className="toast">{toast}</p>}</div>
      </div>
    </UiContext.Provider>
  );
}

/** The block of the menu that is in the middle of the screen. */
function useCurrent(ids: string): string {
  const [now, setNow] = useState('');
  useEffect(() => {
    if (!ids) { setNow(''); return; }
    let frame = 0;
    const look = () => {
      frame = 0; const line = window.innerHeight * 0.45; let found = '';
      for (const id of ids.split(',')) { const r = document.getElementById(id)?.getBoundingClientRect(); if (r && r.top <= line && r.bottom > line) found = id; }
      setNow(found);
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(look); };
    look(); window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(frame); };
  }, [ids]);
  return now;
}
