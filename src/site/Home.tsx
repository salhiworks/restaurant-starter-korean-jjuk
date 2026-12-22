// The home page: the pull, then the whole menu as a run of colour blocks, then the stall.
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import type { Menu as MenuData, MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { price } from '../lib/format';
import { itemImage, picture } from '../lib/images';
import { Link } from '../lib/router';
import { cart, menu } from '../lib/store';
import { lookFor, type Look } from './Frame';
import { english, Name, sameName } from './names';
import { Pull, type PullHandle } from './Pull';
import { StatusLine } from './StatusLine';
import { goTo, MenuLink, slug, useUi } from './ui';

export function useMedia(query: string) {
  return useSyncExternalStore(
    (onChange) => { const m = matchMedia(query); m.addEventListener('change', onChange); return () => m.removeEventListener('change', onChange); },
    () => matchMedia(query).matches,
    () => false,
  );
}

/** A dish with nothing to choose goes into the order with one press. */
export const onePress = (item: MenuItem) => item.variants.length === 0 && item.modifierGroups.length === 0;
export function fromPrice(item: MenuItem): { from: boolean; amount: number } {
  if (item.price !== null) return { from: false, amount: item.price };
  const open = item.variants.filter((v) => v.available); const all = (open.length ? open : item.variants).map((v) => v.price);
  return { from: all.length > 1, amount: Math.min(...all) };
}
export const soldOut = (item: MenuItem) => !item.available || (item.variants.length > 0 && !item.variants.some((v) => v.available));

export function Home() {
  const state = useReadable(menu);
  const { menu: m, ordering } = state;
  const c = useContent();
  const phone = useMedia('(max-width: 719px)');
  const handle = useRef<PullHandle>(null);
  const wanted = c.text('top.item');
  const categories = useMemo(() => (m?.categories ?? []).filter((x) => x.items.length > 0), [m]);
  const looks = c.list('stall.blocks');
  const first = useMemo(() => {
    for (const [i, cat] of categories.entries()) { const item = cat.items.find((x) => sameName(x.name, wanted)); if (item) return soldOut(item) ? null : { item, look: lookFor(looks, cat.name, i) }; }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories, wanted, c]);
  const ui = useUi();

  // /#c-skewers (or /#menu) from another page: once the menu is there, go to it.
  const went = useRef(false);
  useEffect(() => {
    if (went.current || !m || !location.hash) return;
    went.current = true;
    const id = location.hash.slice(1);
    requestAnimationFrame(() => goTo(id));
  }, [m]);

  const image = phone ? c.image('top.pullTall') : c.image('top.pull');
  const stall = c.image('visit.image'); const stallPic = picture(stall);
  return (
    <>
      <section className="hero" data-ground="sky" aria-labelledby="hero-h">
        <div className="hero-stage">
          {image && <Pull image={image} axis={phone ? 'y' : 'x'} word={c.text('top.word')} live eager handle={handle} sizes={phone ? '62vw' : '(min-width: 900px) max(122vw, 900px), 158vw'} />}
          {image && <button type="button" className="pull-btn" onClick={() => handle.current?.pull()}>{c.text('top.button')}</button>}
        </div>
        <div className="hero-foot" data-ground={phone ? 'black' : undefined}>
          <h1 id="hero-h">{c.text('top.headline')}</h1>
          <div className="hero-order">
            {first && m ? (
              <>
                <p className="hero-dish"><Name text={first.item.name} /> <span className="num">{price(fromPrice(first.item).amount, m.currency)}</span></p>
                <button type="button" className="press press--accent" onClick={(e) => (onePress(first.item) ? ui.addDish(first.item, e.currentTarget) : ui.openDish(first.item, first.look.ground))}>
                  {onePress(first.item) ? 'Add to order' : 'Order one'}
                </button>
              </>
            ) : <MenuLink className="press press--accent">See the menu</MenuLink>}
          </div>
          {ordering && <StatusLine status={ordering} />}
        </div>
      </section>

      <div id="menu" className="menu">
        <h2 className="sr-only" tabIndex={-1}>Menu</h2>
        {c.on('notice.show') && <p className="notice">{c.text('notice.text')}</p>}
        {!m && (state.error
          ? <div className="page" data-ground="cheese"><p className="lead" role="alert">The menu did not load.</p><p><button type="button" className="press" onClick={() => void menu.load()}>Try again</button></p></div>
          : <div className="page menu-wait" data-ground="cheese"><p className="lead" role="status">Getting the menu…</p></div>)}
        {m && categories.map((cat, i) => <Block key={cat.id} name={cat.name} description={cat.description} items={cat.items} look={lookFor(looks, cat.name, i)} menu={m} />)}
      </div>

      <section className="stall" data-ground="black" aria-labelledby="stall-h">
        {stall && stallPic && <img src={stallPic.src} srcSet={stallPic.srcSet} sizes="(min-width: 900px) 62vw, 100vw" alt={stall.alt} width={stall.w} height={stall.h} loading="lazy" decoding="async" />}
        <div className="stall-words">
          <h2 id="stall-h" className="block-name">{c.text('visit.title')}</h2>
          <p><Link to="/visit" className="press">Find the stall</Link></p>
          <p><Link to="/how-to-pull" className="plain-link">{c.text('how.title')}</Link></p>
        </div>
      </section>
    </>
  );
}

/** One category: a colour block from edge to edge. The words are the same everywhere; the layout is CSS. */
function Block({ name, description, items, look, menu: m }: { name: string; description?: string | null; items: MenuItem[]; look: Look; menu: MenuData }) {
  const id = `c-${slug(english(name))}`;
  const inOrder = useReadable(cart).lines;
  return (
    <section id={id} className={`block block--${look.layout}`} data-ground={look.ground} aria-labelledby={`${id}-h`}>
      <header className="block-head">
        <h2 id={`${id}-h`} className="block-name" tabIndex={-1}><Name text={name} className="block-ko" /></h2>
        {description && <p className="block-note">{description}</p>}
      </header>
      <ul className="dishes" data-count={items.length}>
        {items.map((item) => <Dish key={item.id} item={item} look={look} menu={m} inOrder={inOrder.filter((l) => l.itemId === item.id).reduce((n, l) => n + l.quantity, 0)} />)}
      </ul>
    </section>
  );
}

const SIZES: Record<string, string> = {
  rack: '(min-width: 720px) 19vw, 34vw', pans: '(min-width: 720px) 52vw, 112vw', rolls: '(min-width: 720px) 60vw, 100vw',
  cups: '(min-width: 720px) 34vw, 78vw', skewers: '(min-width: 720px) 78vw, 118vw', pair: '(min-width: 720px) 46vw, 94vw', glasses: '(min-width: 720px) 25vw, 46vw',
};

function Dish({ item, look, menu: m, inOrder }: { item: MenuItem; look: Look; menu: MenuData; inOrder: number }) {
  const ui = useUi();
  const path = look.layout === 'list' ? null : itemImage(item);
  const pic = path ? picture({ path }) : null;
  const gone = soldOut(item); const quick = onePress(item); const { from, amount } = fromPrice(item);
  const round = !!path && /\.(jpe?g)$/i.test(path);
  const words = english(item.name);
  return (
    <li className={`dish${pic ? '' : ' dish--words'}${gone ? ' is-gone' : ''}${round ? ' dish--photo' : ''}`}>
      {pic && (
        <div className="dish-pic">
          <picture>
            {pic.avifSrcSet && <source type="image/avif" srcSet={pic.avifSrcSet} sizes={SIZES[look.layout]} />}
            <img src={pic.src} srcSet={pic.srcSet} sizes={SIZES[look.layout]} alt="" loading="lazy" decoding="async" />
          </picture>
          {inOrder > 0 && <span className="count count--dish" data-n={inOrder}><span className="sr-only">{inOrder} in your order</span></span>}
        </div>
      )}
      <div className="dish-words">
        <h3 className="dish-name"><Name text={item.name} /></h3>
        {item.description && <p className="dish-text">{item.description}</p>}
        {item.dietaryTags.length > 0 && <p className="dish-tags">{item.dietaryTags.map((t) => t.label).join(', ')}</p>}
        <p className="dish-buy">
          <span className="dish-price">{from && 'from '}<span className="num">{price(amount, m.currency)}</span></span>
          {gone ? <span className="dish-gone">Sold out</span>
            : quick ? <button type="button" className="press press--small dish-press" aria-label={`Add ${words}`} onClick={(e) => ui.addDish(item, e.currentTarget)}>Add</button>
            : <button type="button" className="press press--small dish-press" aria-label={`Choose ${words}`} aria-haspopup="dialog" onClick={() => ui.openDish(item, look.ground)}>Choose</button>}
        </p>
      </div>
    </li>
  );
}
