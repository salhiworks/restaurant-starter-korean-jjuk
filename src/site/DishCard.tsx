// One dish, large, on a card in the colour of its block: size, coat, dust, dip, heat, a note.
// The engine's selection controller checks every rule; this only shows them. When a coat has a
// dish of its own on the menu (a potato coat, the potato dog), the picture changes with the choice.
import { useEffect, useRef, useState } from 'react';
import type { Menu as MenuData, MenuItem } from '@profitstudio/restaurant-engine';
import { useItemSelection } from '@profitstudio/restaurant-engine/react';
import { money, price } from '../lib/format';
import { itemImage, picture } from '../lib/images';
import { cart } from '../lib/store';
import { english, Name } from './names';
import { calm, type Ground } from './ui';

export function Close({ onClick }: { onClick(): void }) {
  return (
    <button type="button" className="close" aria-label="Close" onClick={onClick}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="3" /></svg>
    </button>
  );
}

/** The dish in the same category whose name begins with a word of this choice ("Potato cubes": the potato dog). */
function lookalike(menu: MenuData, item: MenuItem, option: string): MenuItem | null {
  const family = menu.categories.find((c) => c.items.some((i) => i.id === item.id))?.items ?? [];
  const words = option.toLowerCase();
  return family.find((i) => { const w = english(i.name).toLowerCase().split(/\s/)[0]; return i.id !== item.id && w.length > 4 && words.includes(w) && !!itemImage(i); }) ?? null;
}

export function DishCard({ item, ground, menu: m, onClose }: { item: MenuItem; ground: Ground; menu: MenuData; onClose(added: string | null): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const sel = useItemSelection(item);
  const [attempt, setAttempt] = useState(0);
  const added = useRef(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  // After a refused "Add", bring the first problem into view and give it focus.
  useEffect(() => {
    if (!attempt) return;
    const el = ref.current?.querySelector<HTMLElement>('.problem');
    el?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    el?.focus({ preventScroll: true });
  }, [attempt]);
  const add = () => {
    const line = sel.selection.confirm();
    if (!line) { setAttempt((n) => n + 1); return; }
    cart.add(line);
    added.current = true;
    ref.current?.close();
  };
  const tried = attempt > 0;
  const sizeMissing = tried && item.variants.length > 0 && !sel.variantId && !!sel.problem;
  let shown: MenuItem = item;
  for (const g of sel.groups) if (g.control === 'radio') for (const o of g.group.options) if (g.selected.includes(o.id)) shown = lookalike(m, item, o.name) ?? shown;
  const path = itemImage(shown); const pic = path ? picture({ path }) : null;
  const total = sel.unitEstimate !== null ? sel.unitEstimate * sel.quantity : null;
  return (
    <dialog ref={ref} className="card" data-ground={ground} aria-labelledby="dish-h"
      onClose={() => onClose(added.current ? item.name : null)}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <form className={`card-in${pic ? '' : ' card-in--words'}`} method="dialog" onSubmit={(e) => { e.preventDefault(); add(); }} noValidate>
        <Close onClick={() => ref.current?.close()} />
        <div className="card-scroll">
          {pic && (
            <div className={`card-pic${/\.jpe?g$/i.test(path!) ? ' card-pic--photo' : ''}`} key={path}>
              <img src={pic.src} srcSet={pic.srcSet} sizes="(min-width: 900px) 520px, 90vw" alt="" onLoad={(e) => { const i = e.currentTarget; i.dataset.shape = i.naturalHeight > i.naturalWidth * 1.8 ? 'tall' : i.naturalWidth > i.naturalHeight * 1.8 ? 'long' : 'even'; }} />
            </div>
          )}
          <div className="card-words">
            <h2 id="dish-h" className="card-name"><Name text={item.name} className="card-ko" /></h2>
            {item.description && <p className="card-text">{item.description}</p>}
            {item.variants.length > 0 && (
              <fieldset aria-invalid={sizeMissing ? true : undefined} aria-describedby={sizeMissing ? 'size-problem' : undefined}>
                <legend className="ask">Size <span className="ask-rule">Choose one</span></legend>
                <div className="picks">
                  {item.variants.map((v) => (
                    <label key={v.id} className="pick">
                      <input type="radio" name="variant" checked={sel.variantId === v.id} disabled={!v.available} onChange={() => sel.selection.chooseVariant(v.id)} />
                      <span>{v.name}</span>
                      <span className="pick-more">{v.available ? price(v.price, m.currency) : 'sold out'}</span>
                    </label>
                  ))}
                </div>
                {sizeMissing && <p id="size-problem" className="problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
              </fieldset>
            )}
            {sel.groups.map((g) => (
              <fieldset key={g.group.id} aria-describedby={g.problem ? g.ids.problem : undefined} aria-invalid={g.problem ? true : undefined}>
                <legend id={g.ids.legend} className="ask">{g.group.name} <span id={g.ids.rule} className="ask-rule">{g.rule}</span></legend>
                <div className="picks">
                  {g.group.options.map((o) => (
                    <label key={o.id} className="pick">
                      <input type={g.control} name={`g-${g.group.id}`} checked={g.selected.includes(o.id)} disabled={!o.available} onChange={() => sel.selection.toggleOption(g.group.id, o.id)} />
                      <span><Name text={o.name} /></span>
                      {!o.available ? <span className="pick-more">sold out</span> : o.priceDelta ? <span className="pick-more">+{price(o.priceDelta, m.currency)}</span> : null}
                    </label>
                  ))}
                </div>
                {g.problem && <p id={g.ids.problem} className="problem" tabIndex={-1}>{g.problem}</p>}
              </fieldset>
            ))}
            {item.allowInstructions && (
              <div className="field">
                <label htmlFor="dish-note">Note for the kitchen <span className="field-opt">(optional)</span></label>
                <textarea id="dish-note" maxLength={200} rows={2} value={sel.instructions} onChange={(e) => sel.selection.setInstructions(e.target.value)} />
              </div>
            )}
            <div className="card-facts">
              {item.dietaryTags.length > 0 && <p>{item.dietaryTags.map((t) => t.label).join(', ')}</p>}
              {item.allergenInfo === 'provided'
                ? (item.allergens.length > 0
                  ? <p><strong>Allergens:</strong> {item.allergens.map((a) => `${a.label}${a.level === 'may_contain' ? ' (may contain)' : ''}`).join(', ')}</p>
                  : <p>No listed allergens.</p>)
                : <p>Allergen information not provided. Ask us before you order.</p>}
            </div>
          </div>
        </div>
        {tried && sel.problem && !sizeMissing && !sel.groups.some((g) => g.problem) && <p className="problem card-problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
        <div className="card-foot">
          <Stepper value={sel.quantity} max={item.maxQuantity} onChange={(n) => sel.selection.setQuantity(n)} label="Quantity" />
          <button type="submit" className="press press--accent card-add"><span>Add to order</span>{total !== null && <span className="num">{money(total, m.currency)}</span>}</button>
        </div>
      </form>
    </dialog>
  );
}

export function Stepper({ value, max, onChange, onRemove, label, of }: { value: number; max?: number; onChange(n: number): void; onRemove?(): void; label: string; of?: string }) {
  const remove = value === 1 && !!onRemove; const suffix = of ? ` ${of}` : '';
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label={remove ? `Remove${suffix}` : `One fewer${suffix}`} disabled={value <= 1 && !onRemove} onClick={() => (remove ? onRemove!() : onChange(value - 1))}>
        <svg viewBox="0 0 20 20" aria-hidden="true">{remove ? <path d="M4.5 4.5l11 11M15.5 4.5l-11 11" /> : <path d="M4 10h12" />}</svg>
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={`One more${suffix}`} disabled={max !== undefined && value >= max} onClick={() => onChange(value + 1)}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg>
      </button>
    </div>
  );
}
