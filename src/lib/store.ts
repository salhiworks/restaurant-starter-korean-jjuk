// Shared storefront state: one cart, one menu, one checkout for every page.
import { createCart, createCheckout, createMenuController } from '@profitstudio/restaurant-engine/storefront';
import { site } from '../content/site';
import { client, mode } from './engine';

const local = (() => { try { return window.localStorage; } catch { return null; } })();
const session = (() => { try { return window.sessionStorage; } catch { return null; } })();
const ns = `${site.starterId}:${mode}`;

export const menu = createMenuController(client);
export const cart = createCart({ storage: local, storageKey: `${ns}:cart` });
export const checkout = createCheckout({ client, cart, pendingStorage: session, pendingKey: `${ns}:pending-order`, locale: site.locale });

/** Orders placed from this browser (tracking tokens stay in this browser only). */
const ORDERS = `${ns}:my-orders`;
export function rememberOrder(code: string, token: string) {
  try {
    const list = JSON.parse(local?.getItem(ORDERS) ?? '[]') as { code: string; token: string }[];
    local?.setItem(ORDERS, JSON.stringify([{ code, token }, ...list.filter((o) => o.code !== code)].slice(0, 10)));
  } catch { /* storage refused: the confirmation page still shows the link */ }
}
export function myOrders(): { code: string; token: string }[] {
  try { return JSON.parse(local?.getItem(ORDERS) ?? '[]'); } catch { return []; }
}
export function forgetMyOrders() {
  try { local?.removeItem(ORDERS); } catch { /* ignore */ }
}
