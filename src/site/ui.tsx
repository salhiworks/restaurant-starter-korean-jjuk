// What every page can ask of the frame: open the order, land a sticker on its button, open a dish,
// and take the customer to the menu (from any page).
import { createContext, useContext, type MouseEvent, type ReactNode } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { navigate } from '../lib/router';

export type Ground = 'cheese' | 'tangerine' | 'sky' | 'black' | 'white';
export interface Ui {
  openOrder(): void;
  /** Opens the dish: its options in the colour of its block. */
  openDish(item: MenuItem, ground: Ground): void;
  /** One press: a dish without choices goes straight into the order. `from` is what was pressed. */
  addDish(item: MenuItem, from: HTMLElement): void;
}
export const UiContext = createContext<Ui | null>(null);
export function useUi(): Ui {
  const ui = useContext(UiContext);
  if (!ui) throw new Error('useUi outside <Frame>');
  return ui;
}

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const slug = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Scrolls to a part of the page and moves keyboard focus to its heading (without a second jump). */
export function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  el.querySelector<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true });
  return true;
}

function Jump({ id, className, children, onClick, current }: { id: string; className?: string; children: ReactNode; onClick?(): void; current?: boolean }) {
  return (
    <a href={`/#${id}`} className={className} aria-current={current ? 'location' : undefined} onClick={(e: MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      onClick?.();
      if (location.pathname === '/' && goTo(id)) return;
      navigate(`/#${id}`);
    }}>{children}</a>
  );
}
export const SectionLink = Jump;
export const MenuLink = (p: { className?: string; children: ReactNode; onClick?(): void }) => <Jump id="menu" {...p} />;
