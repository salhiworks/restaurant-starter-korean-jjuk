// The website's editable content, read once for the whole site: the published
// copy (or the starter defaults), or the owner's unsaved draft inside the
// dashboard's preview frame. In the demo it re-reads when another tab publishes.
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import type { ImageValue, LinkValue } from '@profitstudio/restaurant-engine';
import { useSiteContent, type SiteContentState } from '@profitstudio/restaurant-engine/react';
import { JJUK_CONTENT } from '../content/schema';
import { client, demo } from './engine';

type Content = SiteContentState<typeof JJUK_CONTENT>;
const Ctx = createContext<Content | null>(null);
const subscribe = demo ? (l: () => void) => demo!.subscribe(l) : undefined;

export function ContentProvider({ children }: { children: ReactNode }) {
  const content = useSiteContent(client, JJUK_CONTENT, { subscribe });
  const accent = String(content.values['brand.accent']);
  // The one place a colour from the owner reaches the page: a validated CSS variable.
  useEffect(() => { document.documentElement.style.setProperty('--accent', accent); }, [accent]);
  return <Ctx.Provider value={content}>{children}</Ctx.Provider>;
}

/** The content by field id (published, defaults, or the preview's draft): always valid for the schema. */
export function useContent() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useContent outside <ContentProvider>');
  const v = c.values as Record<string, unknown>;
  return {
    text: (id: string) => String(v[id] ?? ''),
    on: (id: string) => v[id] === true,
    image: (id: string) => v[id] as ImageValue | null,
    link: (id: string) => v[id] as LinkValue | null,
    list: (id: string) => (v[id] ?? []) as Record<string, unknown>[],
  };
}
