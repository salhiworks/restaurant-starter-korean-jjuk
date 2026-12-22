// The restaurant dashboard: the same approved <RestaurantAdmin> in every mode.
// demo → on the demo engine (simulated, this browser only); production → on real
// Supabase Auth, where the database checks every role; preview → not available.
import { lazy, Suspense } from 'react';
import { MODE_NOTICES } from '@profitstudio/restaurant-engine';
import { JJUK_CONTENT } from '../content/schema';
import { site } from '../content/site';
import { mode, runtime } from '../lib/engine';
import { imageUrl } from '../lib/images';
import { Link } from '../lib/router';

// The Website page: this starter's editable content, previewed on its own home page.
const siteEditor = { schema: JJUK_CONTENT, previewUrl: import.meta.env.BASE_URL };

// The dashboard and its connection load together, on this page only: in production
// `runtime.admin()` brings Supabase Auth, Realtime and Storage, which the storefront
// pages never download (engine 1.0.0-beta.1). Pictures go to the project's Storage
// bucket in production (owners only; the database and the bucket's policies decide)
// and stay in this browser in the demo.
const Dashboard = lazy(async () => {
  const [m, connection] = await Promise.all([
    import('@profitstudio/restaurant-engine/admin'),
    runtime.admin(),
    import('@profitstudio/restaurant-engine/admin.css'),
  ]);
  const media = { ...connection.media, url: (path: string) => imageUrl(path) ?? '' };
  return { default: () => <m.RestaurantAdmin supabase={connection.supabase} locale={site.locale} media={media} site={siteEditor} accent="#ff5a1f" accentText="#111111" {...(__RESTAURANT_MODE__ === 'demo' ? { feed: { pollMs: 3000, livePollMs: 6000 } } : {})} /> };
});

export function Admin() {
  // Preview has no dashboard (the engine's MODE_CAPABILITIES.preview.dashboard is 'unavailable'). The build-time
  // constant, not the runtime value, so production keeps none of this page or its demo wording.
  if (__RESTAURANT_MODE__ === 'preview') {
    return (
      <div className="admin-unavailable">
        <main id="main" className="main">
          <h1>Restaurant dashboard</h1>
          <p>{MODE_NOTICES.preview.body}</p>
          <p>The dashboard opens once this website is connected to the restaurant’s own Supabase project (production), or in the public demo build.</p>
          <p><Link to="/">Back to the website</Link></p>
        </main>
      </div>
    );
  }
  return (
    <div className="admin-page" data-mode={mode}>
      {__RESTAURANT_MODE__ === 'demo' && (
        <p className="admin-demo-bar" role="note">
          <strong>{MODE_NOTICES.demo.dashboard}</strong> <Link to="/">Back to the website</Link>
        </p>
      )}
      <Suspense fallback={<p role="status" className="main">Loading the dashboard…</p>}>
        <Dashboard />
      </Suspense>
    </div>
  );
}
