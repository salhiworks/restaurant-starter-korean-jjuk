// A tiny history router (no dependency): paths for pages, the hash for secrets (#t=) and the dashboard (#/orders).
import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react';

const listeners = new Set<() => void>();
export function navigate(to: string, replace = false) {
  if (replace) history.replaceState(null, '', to); else history.pushState(null, '', to);
  for (const l of listeners) l();
  // A new page starts at its top. Only an anchor on the page (/#menu) is left to the code that
  // scrolls to it; a secret (#t=…) or the dashboard's route (#/orders) is still a new page.
  if (!/#[A-Za-z][\w-]*$/.test(to)) window.scrollTo({ top: 0 });
}
/** Told after every move inside the website (also to a place on the same page). */
export function onNavigate(l: () => void) { listeners.add(l); window.addEventListener('popstate', l); return () => { listeners.delete(l); window.removeEventListener('popstate', l); }; }
export function usePath(): string {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    listeners.add(on);
    window.addEventListener('popstate', on);
    return () => { listeners.delete(on); window.removeEventListener('popstate', on); };
  }, []);
  return path;
}
export function Link({ to, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  return (
    <a href={to} {...rest} onClick={(e: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(e);
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      navigate(to);
    }} />
  );
}
