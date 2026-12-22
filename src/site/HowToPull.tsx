// The story page: how to get the longest pull, in the order it happens. The heading stretches
// step by step, because that is what the page is about.
import { useContent } from '../lib/content';
import { picture } from '../lib/images';
import { MenuLink } from './ui';

export function HowToPull() {
  const c = useContent();
  const steps = c.list('how.steps'); const image = c.image('how.batter'); const pic = picture(image);
  return (
    <div className="howto" data-ground="tangerine">
      <header className="howto-head">
        <h1 className="title title--huge">{c.text('how.title')}</h1>
        {c.text('how.intro') && <p className="lead">{c.text('how.intro')}</p>}
      </header>
      {image && pic && <img className="howto-pic" src={pic.src} srcSet={pic.srcSet} sizes="(min-width: 900px) 50vw, 100vw" alt={image.alt} width={image.w} height={image.h} decoding="async" />}
      <ol className="howto-steps">
        {steps.map((s, i) => (
          <li key={i} style={{ ['--at' as string]: steps.length > 1 ? i / (steps.length - 1) : 0 }}>
            <h2>{String(s.title)}</h2>
            {s.text ? <p>{String(s.text)}</p> : null}
          </li>
        ))}
      </ol>
      <p className="howto-end"><MenuLink className="press">Get one</MenuLink></p>
    </div>
  );
}
