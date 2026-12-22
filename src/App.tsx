import { useEffect } from 'react';
import { ContentProvider, useContent } from './lib/content';
import { demo } from './lib/engine';
import { usePath } from './lib/router';
import { menu } from './lib/store';
import { Admin } from './site/Admin';
import { OrderPage } from './site/Order';
import { Checkout } from './site/Checkout';
import { Frame } from './site/Frame';
import { Home } from './site/Home';
import { HowToPull } from './site/HowToPull';
import { OrderPlaced, Snapped, Track } from './site/Track';
import { MenuLink } from './site/ui';
import { Visit } from './site/Visit';

const TITLES: Record<string, string> = { '/': '', '/how-to-pull': 'How to pull', '/visit': 'Visit', '/cart': 'Your order', '/checkout': 'Checkout', '/order-placed': 'Order placed', '/track': 'Track your order', '/admin': 'Dashboard' };

function Title({ path }: { path: string }) {
  const name = useContent().text('brand.name');
  useEffect(() => {
    const t = TITLES[path];
    if (t === '') return; // the home page keeps index.html's title (the defaults carry the SEO)
    document.title = `${t ?? 'Not found'} · ${name}`;
  }, [path, name]);
  return null;
}

export function App() {
  const path = usePath().replace(/\/+$/, '') || '/';
  // The menu and ordering status stay fresh: on every page change and, in the demo, whenever the dashboard edits them.
  useEffect(() => { void menu.load(); }, [path]);
  useEffect(() => demo?.subscribe(() => void menu.load()), []);
  if (path === '/admin') return <Admin />;
  const page = (() => {
    switch (path) {
      case '/': return <Home />;
      case '/how-to-pull': return <HowToPull />;
      case '/visit': return <Visit />;
      case '/cart': return <OrderPage />;
      case '/checkout': return <Checkout />;
      case '/order-placed': return <OrderPlaced />;
      case '/track': return <Track />;
      default: return (
        <div className="page page--track" data-ground="cheese">
          <Snapped />
          <h1 className="title">This one snapped.</h1>
          <p className="lead">There is no page at this address.</p>
          <p><MenuLink className="press">See the menu</MenuLink></p>
        </div>
      );
    }
  })();
  return <ContentProvider><Title path={path} /><Frame path={path}>{page}</Frame></ContentProvider>;
}
